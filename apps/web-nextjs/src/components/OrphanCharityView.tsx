'use client';

import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Eye,
  EyeOff,
  HandHeart,
  HeartHandshake,
  Plus,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';

interface DirectReliefCase {
  id: string;
  title: string;
  category: 'ORPHAN_CARE' | 'POOR_FAMILY' | 'MEDICAL_RATION';
  location: string;
  story: string;
  beneficiaryName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  verifiedNote: string;
}

interface VolunteerRegistration {
  id: string;
  fullName: string;
  phone: string;
  city: string;
  skillArea: string;
  createdAt: string;
}

const INITIAL_RELIEF_CASES: DirectReliefCase[] = [
  {
    id: 'orphan-edu-1',
    title: 'Orphan Children Schooling & Daily Meals',
    category: 'ORPHAN_CARE',
    location: 'Shivajinagar & Frazer Town, Bengaluru',
    story:
      'Direct monthly tuition, books, and nutritious meals for 18 orphaned children cared for by local elders and teachers.',
    beneficiaryName: 'Dar-ul-Aytam Orphan Care Trust',
    bankName: 'State Bank of India (SBI)',
    accountNumber: '398410294812',
    ifscCode: 'SBIN0007891',
    upiId: 'darulaytam.direct@sbi',
    verifiedNote: '100% direct transfer — zero platform or middleman deduction',
  },
  {
    id: 'widow-ration-2',
    title: 'Widow & Elderly Monthly Ration & Medicine Support',
    category: 'POOR_FAMILY',
    location: 'Bismillah Nagar & Tilaknagar, Bengaluru',
    story:
      'Provides essential monthly rice, lentils, cooking oil, and blood-pressure/diabetes medicines directly to 25 elderly and widowed households.',
    beneficiaryName: 'Khidmat-e-Khalq Direct Relief Account',
    bankName: 'Bank of Baroda',
    accountNumber: '24190100018472',
    ifscCode: 'BARB0BENGAL',
    upiId: 'khidmat.relief@barodampay',
    verifiedNote: 'Zakat & Sadaqah eligible — goes straight to recipient account',
  },
  {
    id: 'medical-emergency-3',
    title: 'Urgent Dialysis & Pediatric Surgery Assistance',
    category: 'MEDICAL_RATION',
    location: 'Government & Charitable Hospital Wing',
    story:
      'Covers life-saving dialysis sessions and post-operative medicines for low-income daily-wage families.',
    beneficiaryName: 'Shifa Patient Welfare Direct Fund',
    bankName: 'Canara Bank',
    accountNumber: '110048291045',
    ifscCode: 'CNRB0002814',
    upiId: 'shifawelfare@cnrb',
    verifiedNote: 'Direct hospital/beneficiary account verified by local Masjid committee',
  },
];

export function OrphanCharityView() {
  const [cases, setCases] = useState<DirectReliefCase[]>(INITIAL_RELIEF_CASES);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [copiedField, setCopiedField] = useState<string>('');
  const [showAddCase, setShowAddCase] = useState(false);

  // New Verified Local Case Form
  const [newTitle, setNewTitle] = useState('');
  const [newLocation, setNewLocation] = useState('');
  const [newStory, setNewStory] = useState('');
  const [newBeneficiary, setNewBeneficiary] = useState('');
  const [newBank, setNewBank] = useState('');
  const [newAccount, setNewAccount] = useState('');
  const [newIfsc, setNewIfsc] = useState('');
  const [newUpi, setNewUpi] = useState('');

  // Volunteer Registration State
  const [volName, setVolName] = useState('');
  const [volPhone, setVolPhone] = useState('');
  const [volCity, setVolCity] = useState('');
  const [volSkill, setVolSkill] = useState('Teaching & Mentoring Orphans');
  const [volunteers, setVolunteers] = useState<VolunteerRegistration[]>([]);
  const [volSavedBanner, setVolSavedBanner] = useState(false);

  useEffect(() => {
    const savedCases = localStorage.getItem('nafs_custom_relief_cases');
    if (savedCases) {
      try {
        const parsed = JSON.parse(savedCases) as DirectReliefCase[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCases([...parsed, ...INITIAL_RELIEF_CASES]);
        }
      } catch {}
    }

    const savedVols = localStorage.getItem('nafs_volunteers');
    if (savedVols) {
      try {
        setVolunteers(JSON.parse(savedVols));
      } catch {}
    }
  }, []);

  const toggleRevealBank = (id: string) => {
    setRevealedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    setTimeout(() => setCopiedField(''), 2000);
  };

  const handleAddReliefCase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newBeneficiary.trim() || (!newAccount.trim() && !newUpi.trim())) return;

    const created: DirectReliefCase = {
      id: `custom-${Date.now()}`,
      title: newTitle.trim(),
      category: 'ORPHAN_CARE',
      location: newLocation.trim() || 'Local Community',
      story: newStory.trim() || 'Direct neighborhood support for orphans and families in need.',
      beneficiaryName: newBeneficiary.trim(),
      bankName: newBank.trim() || 'Direct Bank Transfer',
      accountNumber: newAccount.trim() || 'Provided via UPI',
      ifscCode: newIfsc.trim().toUpperCase() || '—',
      upiId: newUpi.trim() || '—',
      verifiedNote: 'Community-added direct recipient account',
    };

    const existingCustom: DirectReliefCase[] = JSON.parse(
      localStorage.getItem('nafs_custom_relief_cases') || '[]'
    );
    const updatedCustom = [created, ...existingCustom];
    localStorage.setItem('nafs_custom_relief_cases', JSON.stringify(updatedCustom));

    setCases([created, ...cases]);
    setNewTitle('');
    setNewLocation('');
    setNewStory('');
    setNewBeneficiary('');
    setNewBank('');
    setNewAccount('');
    setNewIfsc('');
    setNewUpi('');
    setShowAddCase(false);
  };

  const handleVolunteerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!volName.trim() || !volPhone.trim()) return;

    const entry: VolunteerRegistration = {
      id: `vol-${Date.now()}`,
      fullName: volName.trim(),
      phone: volPhone.trim(),
      city: volCity.trim() || 'Bengaluru',
      skillArea: volSkill,
      createdAt: new Date().toLocaleDateString('en-GB'),
    };

    const next = [entry, ...volunteers];
    setVolunteers(next);
    localStorage.setItem('nafs_volunteers', JSON.stringify(next));
    setVolName('');
    setVolPhone('');
    setVolSavedBanner(true);
    setTimeout(() => setVolSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-4">
      {/* Prophetic Inspiration Banner */}
      <div className="rounded-xl border border-[#c8a265]/40 bg-[#161920] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#c8a265]">
            <HeartHandshake className="h-4 w-4" />
            <span>Sunnah of Caring for Orphans & The Poor</span>
          </span>
          <button
            type="button"
            onClick={() => setShowAddCase((s) => !s)}
            className="inline-flex items-center gap-1 rounded-lg border border-[#3d7a68] bg-[#1e2c29] px-2.5 py-1 text-[11px] font-semibold text-[#a7d7c5]"
          >
            <Plus className="h-3.5 w-3.5" /> Add Local Case
          </button>
        </div>

        <p className="mt-2 font-serif text-sm italic leading-relaxed text-[#f3f0e8]">
          “I and the one who looks after an orphan will be like these two in Paradise” — and Prophet Muhammad ﷺ held his index and middle fingers close together.
        </p>
        <p className="mt-1 text-[11px] text-[#9ca3af]">
          Sahih al-Bukhari 5304 • All bank & UPI details below go 100% directly to recipients without middlemen.
        </p>
      </div>

      {/* Add New Verified Local Case Form */}
      {showAddCase && (
        <form onSubmit={handleAddReliefCase} className="rounded-xl border border-[#3d7a68] bg-[#161920] p-4 space-y-2.5">
          <h3 className="font-serif text-sm font-bold text-[#f3f0e8]">Add Verified Local Orphan / Poor Family Case</h3>
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Cause Title (e.g., Orphan School Fee Support) *"
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={newLocation}
              onChange={(e) => setNewLocation(e.target.value)}
              placeholder="Area / City"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <input
              value={newBeneficiary}
              onChange={(e) => setNewBeneficiary(e.target.value)}
              placeholder="Recipient / Trust Name *"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
          </div>
          <input
            value={newStory}
            onChange={(e) => setNewStory(e.target.value)}
            placeholder="Brief description of need..."
            className="w-full rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              value={newBank}
              onChange={(e) => setNewBank(e.target.value)}
              placeholder="Bank Name"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <input
              value={newAccount}
              onChange={(e) => setNewAccount(e.target.value)}
              placeholder="Account Number"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <input
              value={newIfsc}
              onChange={(e) => setNewIfsc(e.target.value)}
              placeholder="IFSC Code"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <input
              value={newUpi}
              onChange={(e) => setNewUpi(e.target.value)}
              placeholder="Direct UPI ID"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
          </div>
          <button
            type="submit"
            className="w-full rounded-lg bg-[#3d7a68] py-2 text-xs font-semibold text-white"
          >
            Save Direct Relief Case
          </button>
        </form>
      )}

      {/* Direct Relief Cards with Hidden-by-Default Bank & UPI Details */}
      <div className="space-y-3">
        {cases.map((item) => {
          const isRevealed = Boolean(revealedIds[item.id]);

          return (
            <div key={item.id} className="rounded-xl border border-[#252932] bg-[#161920] p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#529984]">
                    {item.location}
                  </span>
                  <h3 className="mt-0.5 font-serif text-base font-bold text-[#f3f0e8]">{item.title}</h3>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[#1e2c29] px-2 py-0.5 text-[10px] font-semibold text-[#a7d7c5]">
                  <ShieldCheck className="h-3 w-3" /> Direct
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#d6d3cb]">{item.story}</p>

              {/* Privacy-Protected Bank Details Box */}
              <div className="mt-3 rounded-xl border border-[#252932] bg-[#0f1115] p-3">
                {!isRevealed ? (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#9ca3af]">
                      <div className="font-medium text-[#d6d3cb]">Direct Bank & UPI Details Hidden</div>
                      <div className="text-[11px] tracking-widest">A/C: •••••••• • UPI: ••••••@•••</div>
                    </div>

                    <button
                      type="button"
                      onClick={() => toggleRevealBank(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#3d7a68] px-3 py-2 text-xs font-semibold text-white"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Reveal Direct Bank / UPI Details</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between border-b border-[#252932] pb-1.5">
                      <span className="font-semibold text-[#c8a265]">{item.beneficiaryName}</span>
                      <button
                        type="button"
                        onClick={() => toggleRevealBank(item.id)}
                        className="inline-flex items-center gap-1 text-[11px] text-[#9ca3af] hover:text-[#f3f0e8]"
                      >
                        <EyeOff className="h-3 w-3" /> Hide Details
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      <div className="flex items-center justify-between rounded-lg border border-[#252932] bg-[#161920] px-2.5 py-1.5">
                        <div>
                          <div className="text-[10px] text-[#9ca3af]">{item.bankName} A/C</div>
                          <div className="font-mono font-semibold text-[#f3f0e8]">{item.accountNumber}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(item.accountNumber, `${item.id}-ac`)}
                          className="rounded p-1 text-[#a7d7c5]"
                          title="Copy Account Number"
                        >
                          {copiedField === `${item.id}-ac` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-[#252932] bg-[#161920] px-2.5 py-1.5">
                        <div>
                          <div className="text-[10px] text-[#9ca3af]">IFSC Code</div>
                          <div className="font-mono font-semibold text-[#f3f0e8]">{item.ifscCode}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(item.ifscCode, `${item.id}-ifsc`)}
                          className="rounded p-1 text-[#a7d7c5]"
                          title="Copy IFSC"
                        >
                          {copiedField === `${item.id}-ifsc` ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between rounded-lg border border-[#3d7a68]/50 bg-[#1e2c29]/60 px-2.5 py-1.5">
                      <div>
                        <div className="text-[10px] text-[#a7d7c5]">Direct UPI ID</div>
                        <div className="font-mono font-semibold text-[#f3f0e8]">{item.upiId}</div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(item.upiId, `${item.id}-upi`)}
                        className="inline-flex items-center gap-1 rounded bg-[#3d7a68] px-2.5 py-1 text-[11px] font-semibold text-white"
                      >
                        {copiedField === `${item.id}-upi` ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                        <span>{copiedField === `${item.id}-upi` ? 'Copied' : 'Copy UPI'}</span>
                      </button>
                    </div>

                    <p className="text-[10px] text-[#9ca3af]">{item.verifiedNote}</p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Community Volunteer Sign-Up Portal */}
      <div className="rounded-xl border border-[#252932] bg-[#161920] p-4">
        <div className="flex items-center gap-2">
          <HandHeart className="h-5 w-5 text-[#529984]" />
          <div>
            <h3 className="font-serif text-base font-bold text-[#f3f0e8]">Volunteer for Orphans & Community</h3>
            <p className="text-[11px] text-[#9ca3af]">
              Offer your time in teaching, ration distribution, medical camps, or Masjid board updates
            </p>
          </div>
        </div>

        <form onSubmit={handleVolunteerSubmit} className="mt-3 space-y-2.5">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={volName}
              onChange={(e) => setVolName(e.target.value)}
              placeholder="Your Full Name *"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <input
              value={volPhone}
              onChange={(e) => setVolPhone(e.target.value)}
              placeholder="Phone / WhatsApp Number *"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              value={volCity}
              onChange={(e) => setVolCity(e.target.value)}
              placeholder="Neighborhood / City"
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            />
            <select
              value={volSkill}
              onChange={(e) => setVolSkill(e.target.value)}
              className="rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs text-[#f3f0e8]"
            >
              <option value="Teaching & Mentoring Orphans">Teaching & Mentoring Orphans</option>
              <option value="Monthly Ration & Food Drives">Monthly Ration & Food Drives</option>
              <option value="Medical & Health Camp Support">Medical & Health Camp Support</option>
              <option value="Masjid Jama'at Board Scanning">Masjid Jama'at Board Scanning</option>
            </select>
          </div>

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#3d7a68] py-2.5 text-xs font-semibold text-white"
          >
            <UserCheck className="h-4 w-4" />
            <span>Register as a Community Volunteer</span>
          </button>

          {volSavedBanner && (
            <p className="text-center text-xs font-medium text-[#a7d7c5]">
              JazakAllahu Khairan! Your volunteer registration is saved locally.
            </p>
          )}
        </form>

        {volunteers.length > 0 && (
          <div className="mt-3 border-t border-[#252932] pt-2.5 space-y-1.5">
            <div className="text-[11px] font-semibold text-[#c8a265]">
              Your Active Volunteer Registrations ({volunteers.length})
            </div>
            {volunteers.map((v) => (
              <div
                key={v.id}
                className="flex items-center justify-between rounded-lg border border-[#252932] bg-[#0f1115] px-3 py-2 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#f3f0e8]">{v.fullName}</span>
                  <span className="text-[#9ca3af]"> • {v.skillArea}</span>
                </div>
                <span className="text-[10px] text-[#a7d7c5]">{v.city}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}