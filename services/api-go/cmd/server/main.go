package main

import (
    "bytes"
    "encoding/json"
    "fmt"
    "io"
    "log"
    "net/http"
    "net/url"
    "os"
    "strings"
    "sync"
    "time"
)

type CacheItem struct {
    Data      []byte
    ExpiresAt time.Time
}

var (
    memCache = make(map[string]CacheItem)
    cacheMu  sync.RWMutex
    client   = &http.Client{Timeout: 20 * time.Second}
)

func getCache(key string) ([]byte, bool) {
    cacheMu.RLock()
    defer cacheMu.RUnlock()
    item, ok := memCache[key]
    if !ok || time.Now().After(item.ExpiresAt) {
        return nil, false
    }
    return item.Data, true
}

func setCache(key string, data []byte, ttl time.Duration) {
    cacheMu.Lock()
    defer cacheMu.Unlock()
    memCache[key] = CacheItem{Data: data, ExpiresAt: time.Now().Add(ttl)}
}

func withCORS(next http.Handler) http.Handler {
    return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        w.Header().Set("Access-Control-Allow-Origin", "*")
        w.Header().Set("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        w.Header().Set("Access-Control-Allow-Headers", "Content-Type, Authorization")
        if r.Method == http.MethodOptions {
            w.WriteHeader(http.StatusNoContent)
            return
        }
        next.ServeHTTP(w, r)
    })
}

func writeJSON(w http.ResponseWriter, status int, payload any) {
    w.Header().Set("Content-Type", "application/json")
    w.WriteHeader(status)
    _ = json.NewEncoder(w).Encode(payload)
}

func main() {
    port := os.Getenv("PORT")
    if port == "" {
        port = "8080"
    }
    sbURL := strings.TrimRight(os.Getenv("SUPABASE_URL"), "/")
    sbKey := os.Getenv("SUPABASE_SERVICE_KEY")
    geminiKey := os.Getenv("GEMINI_API_KEY")

    mux := http.NewServeMux()

    mux.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
        writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "service": "nafs-api-go"})
    })

    // 1. Exact Location Salah Start & End Timings (GPS Coordinates or Global Address/City)
    mux.HandleFunc("GET /api/v1/waqt", func(w http.ResponseWriter, r *http.Request) {
        lat := r.URL.Query().Get("lat")
        lng := r.URL.Query().Get("lng")
        address := strings.TrimSpace(r.URL.Query().Get("address"))
        school := r.URL.Query().Get("school")
        if school == "" {
            school = "1" // Default Hanafi (1) for India; 0 = Shafi
        }
        dateStr := time.Now().Format("02-01-2006")

        var targetURL string
        var cacheKey string
        if address != "" {
            cacheKey = fmt.Sprintf("waqt_addr_%s_%s_%s", dateStr, strings.ToLower(address), school)
            targetURL = fmt.Sprintf("https://api.aladhan.com/v1/timingsByAddress/%s?address=%s&school=%s", dateStr, url.QueryEscape(address), school)
        } else {
            if lat == "" || lng == "" {
                writeJSON(w, http.StatusBadRequest, map[string]string{"error": "lat/lng or address required"})
                return
            }
            cacheKey = fmt.Sprintf("waqt_geo_%s_%s_%s_%s", dateStr, lat, lng, school)
            targetURL = fmt.Sprintf("https://api.aladhan.com/v1/timings/%s?latitude=%s&longitude=%s&school=%s", dateStr, lat, lng, school)
        }

        if cached, ok := getCache(cacheKey); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }

        resp, err := client.Get(targetURL)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        data, _ := io.ReadAll(resp.Body)
        if resp.StatusCode == http.StatusOK {
            setCache(cacheKey, data, 6*time.Hour)
        }
        w.Header().Set("Content-Type", "application/json")
        w.WriteHeader(resp.StatusCode)
        _, _ = w.Write(data)
    })

    // 2. Nearby Masjids via Supabase PostGIS RPC
    mux.HandleFunc("GET /api/v1/masjids/nearby", func(w http.ResponseWriter, r *http.Request) {
        lat := r.URL.Query().Get("lat")
        lng := r.URL.Query().Get("lng")
        radius := r.URL.Query().Get("radius")
        if lat == "" || lng == "" {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "lat and lng required"})
            return
        }
        if radius == "" {
            radius = "5000"
        }

        body := fmt.Sprintf(`{"user_lat":%s,"user_lng":%s,"radius_meters":%s}`, lat, lng, radius)
        req, _ := http.NewRequest(http.MethodPost, sbURL+"/rest/v1/rpc/nearby_masjids", bytes.NewBufferString(body))
        req.Header.Set("apikey", sbKey)
        req.Header.Set("Authorization", "Bearer "+sbKey)
        req.Header.Set("Content-Type", "application/json")

        resp, err := client.Do(req)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        w.Header().Set("Content-Type", "application/json")
        w.WriteHeader(resp.StatusCode)
        _, _ = io.Copy(w, resp.Body)
    })

    // 3. Publish Verified Local Masjid Timings
    mux.HandleFunc("POST /api/v1/masjids", func(w http.ResponseWriter, r *http.Request) {
        var m map[string]any
        if err := json.NewDecoder(r.Body).Decode(&m); err != nil {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid json"})
            return
        }
        m["location"] = fmt.Sprintf("SRID=4326;POINT(%v %v)", m["lng"], m["lat"])
        payload, _ := json.Marshal(m)

        req, _ := http.NewRequest(http.MethodPost, sbURL+"/rest/v1/masjids", bytes.NewBuffer(payload))
        req.Header.Set("apikey", sbKey)
        req.Header.Set("Authorization", "Bearer "+sbKey)
        req.Header.Set("Content-Type", "application/json")
        req.Header.Set("Prefer", "return=representation")

        resp, err := client.Do(req)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        w.Header().Set("Content-Type", "application/json")
        w.WriteHeader(resp.StatusCode)
        _, _ = io.Copy(w, resp.Body)
    })

    // 4. AI Masjid LED Board Auto-Capture + Waqt Cross-Validation
    mux.HandleFunc("POST /api/v1/masjids/scan", func(w http.ResponseWriter, r *http.Request) {
        if geminiKey == "" {
            writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "GEMINI_API_KEY not configured on server"})
            return
        }
        var reqBody struct {
            ImageBase64 string            `json:"image_base64"`
            MimeType    string            `json:"mime_type"`
            WaqtContext map[string]string `json:"waqt_context"`
        }
        if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil || reqBody.ImageBase64 == "" {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "image_base64 required"})
            return
        }
        if reqBody.MimeType == "" {
            reqBody.MimeType = "image/jpeg"
        }

        waqtHint := ""
        if len(reqBody.WaqtContext) > 0 {
            wb, _ := json.Marshal(reqBody.WaqtContext)
            waqtHint = " Local astronomical Waqt start times for cross-checking: " + string(wb) + "."
        }

        prompt := "Extract mosque name, locality, and prayer timings from this masjid LED indicator board or timetable. Normalize all times to 24-hour HH:MM format (e.g., Zuhr 1:30 -> 13:30, Asr 4:45 -> 16:45, Maghrib 6:10 -> 18:10, Isha 8:15 -> 20:15). If only one time is shown per prayer, put it in _jamaat." + waqtHint + " Also add a short 1-sentence string field 'ai_verification_note' confirming whether all extracted Jama'at times fall cleanly inside the valid Waqt windows or if any timing needs human check. Return ONLY valid raw JSON with keys: name, locality, fajr_azan, fajr_jamaat, zuhr_azan, zuhr_jamaat, asr_azan, asr_jamaat, maghrib_azan, maghrib_jamaat, isha_azan, isha_jamaat, juma_jamaat, ai_verification_note."

        gemPayload := map[string]any{
            "contents": []any{
                map[string]any{
                    "parts": []any{
                        map[string]string{"text": prompt},
                        map[string]any{"inline_data": map[string]string{"mime_type": reqBody.MimeType, "data": reqBody.ImageBase64}},
                    },
                },
            },
        }
        b, _ := json.Marshal(gemPayload)
        resp, err := client.Post("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key="+geminiKey, "application/json", bytes.NewBuffer(b))
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()

        var gemResp struct {
            Candidates []struct {
                Content struct {
                    Parts []struct {
                        Text string `json:"text"`
                    } `json:"parts"`
                } `json:"content"`
            } `json:"candidates"`
        }
        if err := json.NewDecoder(resp.Body).Decode(&gemResp); err != nil || len(gemResp.Candidates) == 0 {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": "failed to parse AI response"})
            return
        }
        clean := strings.TrimSpace(gemResp.Candidates[0].Content.Parts[0].Text)
        clean = strings.TrimPrefix(clean, "```json")
        clean = strings.TrimPrefix(clean, "```")
        clean = strings.TrimSuffix(clean, "```")
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write([]byte(strings.TrimSpace(clean)))
    })

    // 5. Unique AI Feature: Smart Salah & Masjid Departure Coach
    mux.HandleFunc("POST /api/v1/ai/salah-coach", func(w http.ResponseWriter, r *http.Request) {
        if geminiKey == "" {
            writeJSON(w, http.StatusServiceUnavailable, map[string]string{"error": "GEMINI_API_KEY not configured"})
            return
        }
        var reqBody struct {
            CurrentTime    string `json:"current_time"`
            LocationLabel  string `json:"location_label"`
            MasjidName     string `json:"masjid_name"`
            DistanceMeters float64 `json:"distance_meters"`
            NextPrayer     string `json:"next_prayer"`
            WaqtStart      string `json:"waqt_start"`
            WaqtEnd        string `json:"waqt_end"`
            JamaatTime     string `json:"jamaat_time"`
        }
        if err := json.NewDecoder(r.Body).Decode(&reqBody); err != nil {
            writeJSON(w, http.StatusBadRequest, map[string]string{"error": "invalid payload"})
            return
        }

        prompt := fmt.Sprintf(
            "You are an understated, practical Islamic prayer time advisor in the NAfs app. Current local time: %s in %s. Nearest Masjid: %s (%.0f meters away). Upcoming Salah: %s (Waqt window: %s to %s, Masjid Jama'at: %s). Write 2 concise, calm sentences telling the user: (1) the exact minute they should begin Wudu and leave home based on walking speed (~80m/min) to catch Takbir-e-Ula, and (2) a brief Sunnah reminder relevant to this prayer time. No emojis, no markdown headers, no preachy filler.",
            reqBody.CurrentTime, reqBody.LocationLabel, reqBody.MasjidName, reqBody.DistanceMeters,
            reqBody.NextPrayer, reqBody.WaqtStart, reqBody.WaqtEnd, reqBody.JamaatTime,
        )

        gemPayload := map[string]any{
            "contents": []any{map[string]any{"parts": []any{map[string]string{"text": prompt}}}},
        }
        b, _ := json.Marshal(gemPayload)
        resp, err := client.Post("[https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=](https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=)"+geminiKey, "application/json", bytes.NewBuffer(b))
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()

        var gemResp struct {
            Candidates []struct {
                Content struct {
                    Parts []struct {
                        Text string `json:"text"`
                    } `json:"parts"`
                } `json:"content"`
            } `json:"candidates"`
        }
        _ = json.NewDecoder(resp.Body).Decode(&gemResp)
        advice := "Begin Wudu 15 minutes before Jama'at so you can walk calmly to the Masjid and pray Sunnat-e-Moakkeda before the Iqamah."
        if len(gemResp.Candidates) > 0 && len(gemResp.Candidates[0].Content.Parts) > 0 {
            advice = strings.TrimSpace(gemResp.Candidates[0].Content.Parts[0].Text)
        }
        writeJSON(w, http.StatusOK, map[string]string{"advice": advice})
    })

    // 6. Multi-User Salah Logs (GET & Upsert)
    mux.HandleFunc("GET /api/v1/salah", func(w http.ResponseWriter, r *http.Request) {
        owner := r.URL.Query().Get("owner_id")
        date := r.URL.Query().Get("date")
        u := fmt.Sprintf("%s/rest/v1/salah_logs?owner_id=eq.%s&prayer_date=eq.%s", sbURL, owner, date)
        req, _ := http.NewRequest(http.MethodGet, u, nil)
        req.Header.Set("apikey", sbKey)
        req.Header.Set("Authorization", "Bearer "+sbKey)

        resp, err := client.Do(req)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        w.Header().Set("Content-Type", "application/json")
        _, _ = io.Copy(w, resp.Body)
    })

    mux.HandleFunc("POST /api/v1/salah", func(w http.ResponseWriter, r *http.Request) {
        raw, _ := io.ReadAll(r.Body)
        req, _ := http.NewRequest(http.MethodPost, sbURL+"/rest/v1/salah_logs", bytes.NewBuffer(raw))
        req.Header.Set("apikey", sbKey)
        req.Header.Set("Authorization", "Bearer "+sbKey)
        req.Header.Set("Content-Type", "application/json")
        req.Header.Set("Prefer", "resolution=merge-duplicates")

        resp, err := client.Do(req)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        writeJSON(w, http.StatusOK, map[string]string{"status": "saved"})
    })

    // 7. Cached Quran.com API v4 Endpoints (Chapters, Word-by-Word Verses, Resources & Tafsirs)
    mux.HandleFunc("GET /api/v1/quran/chapters", func(w http.ResponseWriter, r *http.Request) {
        if cached, ok := getCache("quran_chapters"); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }
        resp, err := client.Get("[https://api.quran.com/api/v4/chapters?language=en](https://api.quran.com/api/v4/chapters?language=en)")
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        data, _ := io.ReadAll(resp.Body)
        setCache("quran_chapters", data, 24*time.Hour)
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write(data)
    })

    mux.HandleFunc("GET /api/v1/quran/chapters/{id}", func(w http.ResponseWriter, r *http.Request) {
        id := r.PathValue("id")
        translations := r.URL.Query().Get("translations")
        if translations == "" {
            translations = "131"
        }
        audio := r.URL.Query().Get("audio")
        if audio == "" {
            audio = "7"
        }
        cacheKey := fmt.Sprintf("quran_surah_wbw_%s_%s_%s", id, translations, audio)
        if cached, ok := getCache(cacheKey); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }
        u := fmt.Sprintf("[https://api.quran.com/api/v4/verses/by_chapter/%s?language=en&words=true&word_fields=text_uthmani,text_indopak&translations=%s&translation_fields=resource_name&audio=%s&fields=text_uthmani,text_indopak&per_page=300](https://api.quran.com/api/v4/verses/by_chapter/%s?language=en&words=true&word_fields=text_uthmani,text_indopak&translations=%s&translation_fields=resource_name&audio=%s&fields=text_uthmani,text_indopak&per_page=300)", id, translations, audio)
        resp, err := client.Get(u)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        data, _ := io.ReadAll(resp.Body)
        setCache(cacheKey, data, 24*time.Hour)
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write(data)
    })

    mux.HandleFunc("GET /api/v1/quran/resources", func(w http.ResponseWriter, r *http.Request) {
        if cached, ok := getCache("quran_resources"); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }
        trResp, err := client.Get("[https://api.quran.com/api/v4/resources/translations?language=en](https://api.quran.com/api/v4/resources/translations?language=en)")
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer trResp.Body.Close()
        var trData any
        _ = json.NewDecoder(trResp.Body).Decode(&trData)

        tfResp, err := client.Get("[https://api.quran.com/api/v4/resources/tafsirs?language=en](https://api.quran.com/api/v4/resources/tafsirs?language=en)")
        var tfData any
        if err == nil {
            defer tfResp.Body.Close()
            _ = json.NewDecoder(tfResp.Body).Decode(&tfData)
        }

        out, _ := json.Marshal(map[string]any{"translations": trData, "tafsirs": tfData})
        setCache("quran_resources", out, 24*time.Hour)
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write(out)
    })

    mux.HandleFunc("GET /api/v1/quran/tafsir/{tafsirId}/{verseKey}", func(w http.ResponseWriter, r *http.Request) {
        tafsirId := r.PathValue("tafsirId")
        verseKey := r.PathValue("verseKey")
        cacheKey := "tafsir_" + tafsirId + "_" + verseKey
        if cached, ok := getCache(cacheKey); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }
        u := fmt.Sprintf("[https://api.quran.com/api/v4/tafsirs/%s/by_ayah/%s](https://api.quran.com/api/v4/tafsirs/%s/by_ayah/%s)", tafsirId, verseKey)
        resp, err := client.Get(u)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer resp.Body.Close()
        data, _ := io.ReadAll(resp.Body)
        setCache(cacheKey, data, 24*time.Hour)
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write(data)
    })

    // 8. Cached Hadith Proxy
    mux.HandleFunc("GET /api/v1/hadith/{book}/{num}", func(w http.ResponseWriter, r *http.Request) {
        book := r.PathValue("book")
        num := r.PathValue("num")
        cacheKey := "hadith_" + book + "_" + num
        if cached, ok := getCache(cacheKey); ok {
            w.Header().Set("Content-Type", "application/json")
            _, _ = w.Write(cached)
            return
        }
        enURL := fmt.Sprintf("[https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-%s/%s.min.json](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/eng-%s/%s.min.json)", book, num)
        arURL := fmt.Sprintf("[https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-%s/%s.min.json](https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/ara-%s/%s.min.json)", book, num)

        enResp, err := client.Get(enURL)
        if err != nil {
            writeJSON(w, http.StatusBadGateway, map[string]string{"error": err.Error()})
            return
        }
        defer enResp.Body.Close()
        var enData any
        _ = json.NewDecoder(enResp.Body).Decode(&enData)

        var arData any
        if arResp, err := client.Get(arURL); err == nil {
            defer arResp.Body.Close()
            _ = json.NewDecoder(arResp.Body).Decode(&arData)
        }

        out, _ := json.Marshal(map[string]any{"english": enData, "arabic": arData})
        setCache(cacheKey, out, 24*time.Hour)
        w.Header().Set("Content-Type", "application/json")
        _, _ = w.Write(out)
    })

    log.Printf("NAfs Go API listening on :%s", port)
    log.Fatal(http.ListenAndServe(":"+port, withCORS(mux)))
}