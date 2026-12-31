"use client";

import { LoveDays, LoveLast, NextVisit, isLove } from "@/lib/love";
import React, { createContext, useContext, useState, useEffect, useRef } from "react";
import { format } from "date-fns";
import { db } from "@/lib/firebase";
import { doc, onSnapshot, setDoc, runTransaction, deleteField } from "firebase/firestore";
import { UserLocation, CITY_PRESETS } from "@/lib/prayer-times";
import { JournalDayEntry, SingleJournalEntry, withoutSamples, unsyncedEntries, mergeEntries } from "@/lib/journal";
import { onAuthStateChanged } from "firebase/auth";
import { auth, authHeaders, endSession, forgetSessions, lastSession, loadMembership, Membership, saveMembership, savedMembership } from "@/lib/account";
import Splash from "@/components/layout/splash";
import { listChange, mapChange, ListChange } from "@/lib/sync";
import { Account, AccountCurrency, BalanceSetAt, FinanceTransaction, LiquidBalances, balancesAfter } from "@/lib/money";

export type PrayerStatus = "ON_TIME" | "LATE" | "QADA" | "EXEMPT" | "MISSED" | null;
export interface Prayer { id: string; name: string; time: string; husband: PrayerStatus; wife: PrayerStatus; }
export interface Task { 
  id: string; 
  title: string; 
  urgency: "HIGH" | "MEDIUM" | "LOW"; 
  category: string; 
  due: string; 
  completed?: boolean;
  completedAt?: number;
  createdAt?: number;
  assignedTo?: "HUSBAND" | "WIFE" | "SHARED";
}

export interface PantryItem { id: number; name: string; quantity: string; category: string; checked: boolean; }
export interface Workout { id: number; activity: string; duration: number; notes: string; spender: string; }
export interface DailyNutrition { protein: number; proteinGoal: number; }
export interface NutritionDay { husband: DailyNutrition; wife: DailyNutrition; }
export interface CallLog { id: number; name: string; relation: string; lastContacted: string; frequency: number; due: string; status: string; }
export interface VaultRecord { id: number; name: string; location: string; reference: string; notes: string; }

export interface HealthProfile { height: string; weight: string; bloodType: string; allergies: string; notes: string; }
export interface DoctorVisit { id: number; date: string; doctorName: string; patient: string; reason: string; notes: string; }

export interface PeriodCycle {
  id: string;
  startDate: string;
  startTime?: string;
  endDate?: string;
  endTime?: string;
  durationDays?: number;
}

export interface CycleSettings {
  cycleLength: number; // default 28 (days)
  periodDuration: number; // default 5 (days)
  lutealLength: number; // default 14 (days)
  /** Learn the lengths from her own dates; on unless she turns it off */
  auto?: boolean;
}

export interface OvulationLog {
  date: string; // yyyy-MM-dd
  lhTest?: "NOT_TESTED" | "LOW" | "HIGH" | "PEAK";
  cervicalMucus?: "DRY" | "STICKY" | "CREAMY" | "WATERY" | "EGG_WHITE";
  bbt?: string;
  symptoms?: string[];
  intimacy?: boolean;
  notes?: string;
  flow?: "SPOTTING" | "LIGHT" | "MEDIUM" | "HEAVY";
  mood?: "HAPPY" | "CALM" | "SAD" | "ANGRY" | "WORRIED";
}

export interface CoupleDailyAnswer {
  questionId: string;
  husbandAnswer?: string;
  wifeAnswer?: string;
  timestamp?: number;
}

interface GlobalContextType {
  isAuthenticated: boolean;
  /** Signed-in account, which may not have a household yet */
  uid: string | null;
  /** PIN login left on this device by earlier versions */
  legacy: { pin: string; role: "HUSBAND" | "WIFE" } | null;
  enterHousehold: (membership: Membership, movedFromPin?: string) => void;
  logout: () => void;
  activeUser: "HUSBAND" | "WIFE";
  
  relationshipMode: "TOGETHER" | "DISTANCE";
  setRelationshipMode: (mode: "TOGETHER" | "DISTANCE") => void;
  relationshipStartDate: string;
  setRelationshipStartDate: (date: string) => void;
  coupleDailyAnswers: Record<string, CoupleDailyAnswer>;
  submitCoupleDailyAnswer: (questionId: string, answer: string) => void;
  undoCoupleDailyAnswer: (questionId: string) => void;
  
  // Shared Journal Just for Two
  journalEntries: Record<string, JournalDayEntry>;
  saveJournalEntry: (date: string, entry: Partial<SingleJournalEntry>) => void;
  reactToJournalEntry: (date: string, reactionEmoji: string) => void;
  
  husbandTimezone: string;
  setHusbandTimezone: (tz: string) => void;
  wifeTimezone: string;
  setWifeTimezone: (tz: string) => void;

  husbandLocation: UserLocation;
  setHusbandLocation: (loc: UserLocation) => void;
  wifeLocation: UserLocation;
  setWifeLocation: (loc: UserLocation) => void;
  
  husbandName: string;
  setHusbandName: (name: string) => void;
  wifeName: string;
  setWifeName: (name: string) => void;
  
  husbandPhoto: string | null;
  setHusbandPhoto: (photoBase64: string | null) => void;
  wifePhoto: string | null;
  setWifePhoto: (photoBase64: string | null) => void;

  pendingAnimation: "HUG" | "KISS" | "TASK_ALERT" | "PRAYER_ALERT" | "PRAYER_COMPLETE" | "PRAYER_CELEBRATION" | "CARE_NOTE" | "PERIOD_START" | "PERIOD_END" | null;
  interactionPayload: string | null;
  sendInteraction: (type: "HUG" | "KISS" | "TASK_ALERT" | "PRAYER_ALERT" | "PRAYER_COMPLETE" | "PRAYER_CELEBRATION" | "CARE_NOTE" | "PERIOD_START" | "PERIOD_END", payload?: string, target?: "PARTNER" | "BOTH") => void;
  messagePartner: (text: string, url?: string) => void;
  clearPendingAnimation: () => void;
  hasHusbandPush: boolean;
  hasWifePush: boolean;
  
  reminderTone: "GENTLE" | "DIRECT" | "PLAYFUL";
  setReminderTone: (tone: "GENTLE" | "DIRECT" | "PLAYFUL") => void;
  madhhab: "STANDARD" | "HANAFI";
  setMadhhab: (m: "STANDARD" | "HANAFI") => void;

  // Menstrual Cycle & Care Mode (Wife)
  periodActive: boolean;
  periodStartDate: string | null;
  periodEndDate: string | null;
  periodCycles: PeriodCycle[];
  setPeriodCycles: (cycles: PeriodCycle[]) => void;
  cycleSettings: CycleSettings;
  setCycleSettings: (settings: CycleSettings) => void;
  ovulationLogs: Record<string, OvulationLog>;
  logDailyFertility: (date: string, log: Partial<OvulationLog>) => void;
  deleteDailyFertility: (date: string) => void;
  sharePeriodStatus: boolean;
  markPeriodStart: (dateStr?: string, timeStr?: string) => void;
  markPeriodEnd: (dateStr?: string, timeStr?: string) => void;
  updatePeriodCycle: (cycleId: string, updated: Partial<PeriodCycle>) => void;
  deletePeriodCycle: (cycleId: string) => void;
  addPastPeriodCycle: (cycleData: { startDate: string; startTime?: string; endDate: string; endTime?: string }) => void;
  setSharePeriodStatus: (share: boolean) => void;
  sendCareNote: (message: string) => void;

  /** What each account is counted in */
  currencies: Record<Account, string>;
  accountCurrency: AccountCurrency;
  /** The craft studio stays hidden until a home turns it on */
  studioOn: boolean;
  /** Her correction to the counted fasts: minus one for each made up */
  fastsAdjust: number;
  setFastsAdjust: (n: number) => void;
  turnOnStudio: () => void;
  loveLast: LoveLast;
  loveDays: LoveDays;
  /** The day they see each other again */
  nextVisit: NextVisit | null;
  setNextVisit: (visit: NextVisit | null) => void;
  setAccountCurrency: (currency: AccountCurrency) => void;
  
  householdId: string | null;

  // App Data
  globalSelectedDate: string;
  setGlobalSelectedDate: (date: string) => void;
  prayersByDate: Record<string, Prayer[]>;
  setPrayersByDate: (prayers: Record<string, Prayer[]>) => void;
  tasks: Task[];
  setTasks: (tasks: Task[]) => void;

  // New Modules
  pantryItems: PantryItem[];
  setPantryItems: (items: PantryItem[]) => void;
  workoutsByDate: Record<string, Workout[]>;
  setWorkoutsByDate: (workouts: Record<string, Workout[]>) => void;
  nutritionByDate: Record<string, NutritionDay>;
  setNutritionByDate: (nutrition: Record<string, NutritionDay>) => void;
  callsByDate: Record<string, CallLog[]>;
  setCallsByDate: (calls: Record<string, CallLog[]>) => void;
  vaultRecords: VaultRecord[];
  setVaultRecords: (records: VaultRecord[]) => void;
  healthProfiles: { husband: HealthProfile; wife: HealthProfile };
  setHealthProfiles: (profiles: { husband: HealthProfile; wife: HealthProfile }) => void;
  doctorVisits: DoctorVisit[];
  setDoctorVisits: (visits: DoctorVisit[]) => void;
  financeTransactions: FinanceTransaction[];
  setFinanceTransactions: (transactions: FinanceTransaction[]) => void;
  liquidBalances: LiquidBalances;
  balanceSetAt: BalanceSetAt;
  setAccountBalance: (account: Account, amount: number) => void;
}

const EMPTY_PROFILE: HealthProfile = { height: "", weight: "", bloodType: "", allergies: "", notes: "" };

// A list edit waiting to reach the server. `date` is set for lists grouped by day.
interface PendingEdit { household: string; field: string; date?: string; apply: ListChange<any>; }


const SLOW_SAVE_MS = 4000;

const journalKey = (household: string) => `bh_journal_entries_${household}`;

function readJournal(key: string): Record<string, JournalDayEntry> {
  try { return withoutSamples(JSON.parse(localStorage.getItem(key) || "{}")); } catch { return {}; }
}

const GlobalContext = createContext<GlobalContextType | undefined>(undefined);

export const initialPrayers: Prayer[] = [
  { id: "fajr", name: "Fajr", time: "5:00 AM", husband: null, wife: null },
  { id: "dhuhr", name: "Dhuhr", time: "1:00 PM", husband: null, wife: null },
  { id: "asr", name: "Asr", time: "4:30 PM", husband: null, wife: null },
  { id: "maghrib", name: "Maghrib", time: "7:15 PM", husband: null, wife: null },
  { id: "isha", name: "Isha", time: "8:45 PM", husband: null, wife: null },
];

// The household as this phone last saw it, so the app opens with it instead of waiting.
// Photos and the journal have their own copies, and vault records are never kept here.
const COPY_KEY = "bh_household_copy";
function saveCopy(household: string, { husbandPhoto, wifePhoto, journalEntries, vaultRecords, ...data }: any) {
  try { localStorage.setItem(COPY_KEY, JSON.stringify({ household, data })); } catch (e) { localStorage.removeItem(COPY_KEY); }
}
function savedCopy(household: string) {
  try {
    const copy = JSON.parse(localStorage.getItem(COPY_KEY) || "null");
    return copy?.household === household ? copy.data : null;
  } catch (e) { return null; }
}

export function GlobalProvider({ children }: { children: React.ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);
  const [uid, setUid] = useState<string | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [legacy, setLegacy] = useState<GlobalContextType["legacy"]>(null);
  const [householdId, setHouseholdId] = useState<string | null>(null);
  const [activeUser, setActiveUserState] = useState<"HUSBAND" | "WIFE">("HUSBAND");
  const isAuthenticated = !!uid && !!householdId;
  const activeUserRef = useRef<"HUSBAND" | "WIFE">(activeUser);

  useEffect(() => {
    activeUserRef.current = activeUser;
  }, [activeUser]);

  // Shared state default values
  const [relationshipMode, setRelationshipModeState] = useState<"TOGETHER" | "DISTANCE">("TOGETHER");
  const [relationshipStartDate, setRelationshipStartDateState] = useState<string>("2024-05-20");
  const [coupleDailyAnswers, setCoupleDailyAnswersState] = useState<Record<string, CoupleDailyAnswer>>({});
  const [journalEntries, setJournalEntriesState] = useState<Record<string, JournalDayEntry>>({});
  const [husbandTimezone, setHusbandTimezoneState] = useState("Asia/Dubai");
  const [wifeTimezone, setWifeTimezoneState] = useState("Asia/Kolkata");
  const [husbandName, setHusbandNameState] = useState("Husband");
  const [wifeName, setWifeNameState] = useState("Wife");
  const [husbandPhoto, setHusbandPhotoState] = useState<string | null>(null);
  const [wifePhoto, setWifePhotoState] = useState<string | null>(null);
  const [pendingAnimation, setPendingAnimationState] = useState<"HUG" | "KISS" | "TASK_ALERT" | "PRAYER_ALERT" | "PRAYER_COMPLETE" | "PRAYER_CELEBRATION" | "CARE_NOTE" | "PERIOD_START" | "PERIOD_END" | null>(null);
  const [interactionPayload, setInteractionPayload] = useState<string | null>(null);
  const [lastInteractionTimestamp, setLastInteractionTimestamp] = useState<number>(0);
  const lastInteractionTimestampRef = useRef<number>(0);
  const [hasHusbandPush, setHasHusbandPush] = useState<boolean>(false);
  const [hasWifePush, setHasWifePush] = useState<boolean>(false);
  const [reminderTone, setReminderToneState] = useState<"GENTLE" | "DIRECT" | "PLAYFUL">("GENTLE");
  const [madhhab, setMadhhabState] = useState<"STANDARD" | "HANAFI">("STANDARD");
  const [currency, setCurrencyState] = useState<string>("$");
  const [studioOn, setStudioOnState] = useState(false);
  const [fastsAdjust, setFastsAdjustState] = useState(0);
  const [loveLast, setLoveLast] = useState<LoveLast>({});
  const [loveDays, setLoveDays] = useState<LoveDays>({});
  const [nextVisit, setNextVisitState] = useState<NextVisit | null>(null);
  const [accountCurrency, setAccountCurrencyState] = useState<AccountCurrency>({});
  const [balanceSetAt, setBalanceSetAtState] = useState<BalanceSetAt>({});

  // Dual Locations & Timezones
  const [husbandLocation, setHusbandLocationState] = useState<UserLocation>(CITY_PRESETS["Dubai, UAE"]);
  const [wifeLocation, setWifeLocationState] = useState<UserLocation>(CITY_PRESETS["Mumbai, India"]);

  // Menstrual Cycle, Ovulation & Care Tracking
  const [periodActive, setPeriodActiveState] = useState<boolean>(false);
  const [periodStartDate, setPeriodStartDateState] = useState<string | null>(null);
  const [periodEndDate, setPeriodEndDateState] = useState<string | null>(null);
  const [periodCycles, setPeriodCyclesState] = useState<PeriodCycle[]>([]);
  const [sharePeriodStatus, setSharePeriodStatusState] = useState<boolean>(true);
  const [cycleSettings, setCycleSettingsState] = useState<CycleSettings>({
    cycleLength: 28,
    periodDuration: 5,
    lutealLength: 14
  });
  const [ovulationLogs, setOvulationLogsState] = useState<Record<string, OvulationLog>>({});
  
  const [globalSelectedDate, setGlobalSelectedDate] = useState<string>(format(new Date(), "yyyy-MM-dd"));
  const [prayersByDate, setPrayersByDateState] = useState<Record<string, Prayer[]>>({});
  const [tasks, setTasksState] = useState<Task[]>([]);

  // New modules state
  const [pantryItems, setPantryItemsState] = useState<PantryItem[]>([]);
  const [workoutsByDate, setWorkoutsByDateState] = useState<Record<string, Workout[]>>({});
  const [nutritionByDate, setNutritionByDateState] = useState<Record<string, NutritionDay>>({});
  const [callsByDate, setCallsByDateState] = useState<Record<string, CallLog[]>>({});
  const [vaultRecords, setVaultRecordsState] = useState<VaultRecord[]>([]);
  const [healthProfiles, setHealthProfilesState] = useState<{ husband: HealthProfile; wife: HealthProfile }>({
    husband: { height: "", weight: "", bloodType: "", allergies: "", notes: "" },
    wife: { height: "", weight: "", bloodType: "", allergies: "", notes: "" }
  });
  const [doctorVisits, setDoctorVisitsState] = useState<DoctorVisit[]>([]);
  const [financeTransactions, setFinanceTransactionsState] = useState<FinanceTransaction[]>([]);
  const [liquidBalances, setLiquidBalancesState] = useState<LiquidBalances>({ husband: 0, wife: 0 });

  const [saveFailed, setSaveFailed] = useState(false);
  const pendingEdits = useRef<PendingEdit[]>([]);
  const editQueue = useRef<Promise<void>>(Promise.resolve());

  const show = (data: any) => {
    if (data.relationshipMode) setRelationshipModeState(data.relationshipMode);
    if (data.relationshipStartDate) setRelationshipStartDateState(data.relationshipStartDate);
    if (data.coupleDailyAnswers) setCoupleDailyAnswersState(data.coupleDailyAnswers);
    if (data.husbandTimezone) setHusbandTimezoneState(data.husbandTimezone);
    if (data.wifeTimezone) setWifeTimezoneState(data.wifeTimezone);
    if (data.husbandName) setHusbandNameState(data.husbandName);
    if (data.wifeName) setWifeNameState(data.wifeName);
    if (data.husbandPhoto !== undefined) {
      setHusbandPhotoState(data.husbandPhoto);
      if (data.husbandPhoto) try { localStorage.setItem("bh_husband_photo", data.husbandPhoto); } catch (e) {}
    }
    if (data.wifePhoto !== undefined) {
      setWifePhotoState(data.wifePhoto);
      if (data.wifePhoto) try { localStorage.setItem("bh_wife_photo", data.wifePhoto); } catch (e) {}
    }
    if (data.currency) setCurrencyState(data.currency);
    setStudioOnState(!!data.studioOn);
    setFastsAdjustState(data.fastsAdjust ?? 0);
    setLoveLast(data.loveLast ?? {});
    setLoveDays(data.loveDays ?? {});
    setNextVisitState(data.nextVisit ?? null);
    if (data.accountCurrency) setAccountCurrencyState(data.accountCurrency);
    if (data.balanceSetAt) setBalanceSetAtState(data.balanceSetAt);
    if (data.reminderTone) setReminderToneState(data.reminderTone);
    if (data.madhhab) setMadhhabState(data.madhhab);
    if (data.husbandLocation) setHusbandLocationState(data.husbandLocation);
    if (data.wifeLocation) setWifeLocationState(data.wifeLocation);
    if (data.periodActive !== undefined) setPeriodActiveState(data.periodActive);
    if (data.periodStartDate !== undefined) setPeriodStartDateState(data.periodStartDate);
    if (data.periodEndDate !== undefined) setPeriodEndDateState(data.periodEndDate);
    if (data.periodCycles) setPeriodCyclesState(data.periodCycles);
    if (data.sharePeriodStatus !== undefined) setSharePeriodStatusState(data.sharePeriodStatus);
    if (data.cycleSettings) setCycleSettingsState(data.cycleSettings);
    if (data.ovulationLogs) setOvulationLogsState(data.ovulationLogs);
    setHasHusbandPush(!!data.husbandPushSubscription);
    setHasWifePush(!!data.wifePushSubscription);
    // Handle legacy flat prayers array migration to object
    if (data.prayersByDate) {
      setPrayersByDateState(data.prayersByDate);
    } else if (data.prayers && Array.isArray(data.prayers)) {
      // Migrate old data
      const todayStr = format(new Date(), "yyyy-MM-dd");
      const migrated = { [todayStr]: data.prayers };
      setPrayersByDateState(migrated);
    }

    if (data.tasks) setTasksState(data.tasks);

    if (data.pantryItems) setPantryItemsState(data.pantryItems);
    if (data.workoutsByDate) setWorkoutsByDateState(data.workoutsByDate);
    if (data.nutritionByDate) setNutritionByDateState(data.nutritionByDate);
    if (data.callsByDate) setCallsByDateState(data.callsByDate);
    if (data.vaultRecords) setVaultRecordsState(data.vaultRecords);
    if (data.healthProfiles) setHealthProfilesState({
      husband: { ...EMPTY_PROFILE, ...data.healthProfiles.husband },
      wife: { ...EMPTY_PROFILE, ...data.healthProfiles.wife }
    });
    if (data.doctorVisits) setDoctorVisitsState(data.doctorVisits);
    if (data.financeTransactions) setFinanceTransactionsState(data.financeTransactions);
    if (data.liquidBalances) setLiquidBalancesState({ husband: 0, wife: 0, ...data.liquidBalances });
  };

  // 1. Initial Load of Auth from LocalStorage
  useEffect(() => {
    setIsMounted(true);
    const pin = localStorage.getItem("bh_household_pin");
    if (pin) {
      setLegacy({ pin, role: localStorage.getItem("bh_user") === "WIFE" ? "WIFE" : "HUSBAND" });
    }

    // Fallback load from localStorage for instant UI before Firebase syncs
    const savedPrayers = localStorage.getItem("bh_prayers_by_date");
    const savedTasks = localStorage.getItem("bh_tasks");
    
    if (savedPrayers) setPrayersByDateState(JSON.parse(savedPrayers));
    if (savedTasks) setTasksState(JSON.parse(savedTasks));

    const savedHusbandPhoto = localStorage.getItem("bh_husband_photo");
    const savedWifePhoto = localStorage.getItem("bh_wife_photo");
    if (savedHusbandPhoto) setHusbandPhotoState(savedHusbandPhoto);
    if (savedWifePhoto) setWifePhotoState(savedWifePhoto);

    const savedTone = localStorage.getItem("bh_reminder_tone") as "GENTLE" | "DIRECT" | "PLAYFUL" | null;
    if (savedTone) setReminderToneState(savedTone);

    const savedMadhhab = localStorage.getItem("bh_madhhab") as "STANDARD" | "HANAFI" | null;
    if (savedMadhhab) setMadhhabState(savedMadhhab);

    const savedCycleSettings = localStorage.getItem("bh_cycle_settings");
    if (savedCycleSettings) try { setCycleSettingsState(JSON.parse(savedCycleSettings)); } catch (e) {}

    const savedOvulationLogs = localStorage.getItem("bh_ovulation_logs");
    if (savedOvulationLogs) try { setOvulationLogsState(JSON.parse(savedOvulationLogs)); } catch (e) {}

    const savedRelStart = localStorage.getItem("bh_relationship_start");
    if (savedRelStart) setRelationshipStartDateState(savedRelStart);

    const savedCoupleAnswers = localStorage.getItem("bh_couple_answers");
    if (savedCoupleAnswers) try { setCoupleDailyAnswersState(JSON.parse(savedCoupleAnswers)); } catch (e) {}

    // Older versions kept one journal copy for every household. Tie it to the
    // current one so entries can never be uploaded to a different household.
    const oldJournal = localStorage.getItem("bh_journal_entries");
    if (oldJournal && pin) {
      try {
        const merged = mergeEntries(readJournal(journalKey(pin)), readJournal("bh_journal_entries"));
        localStorage.setItem(journalKey(pin), JSON.stringify(merged));
        localStorage.removeItem("bh_journal_entries");
      } catch (e) {}
    }

    // Open right away as whoever used this phone last. The account is still checked below,
    // and the database refuses everything until it is.
    const last = lastSession();
    if (last) {
      const copy = savedCopy(last.householdId);
      if (copy) {
        show(copy);
        setActiveUserState(last.role);
        setHouseholdId(last.householdId);
        setUid(last.uid);
        setAuthReady(true);
      }
    }
  }, []);

  // Follow the signed-in account to its household
  useEffect(() => onAuthStateChanged(auth(), async (user) => {
    if (!user) {
      forgetSessions();
      localStorage.removeItem(COPY_KEY);
      setUid(null);
      setHouseholdId(null);
      setAuthReady(true);
      return;
    }
    let membership = savedMembership(user.uid);
    if (!membership) {
      try {
        membership = await loadMembership(user.uid);
        if (membership) saveMembership(user.uid, membership);
      } catch (e) {
        console.error("Could not load household:", e);
        setSaveFailed(true);
      }
    }
    if (membership) {
      setActiveUserState(membership.role);
      setHouseholdId(membership.householdId);
    }
    setUid(user.uid);
    setAuthReady(true);
  }), []);

  // 2. Firebase Sync - Subscribe to Household Document
  useEffect(() => {
    if (!householdId) return;

    const docRef = doc(db, "households", householdId);
    setJournalEntriesState(readJournal(journalKey(householdId)));
    let journalRecovered = false;
    
    // Subscribe to real-time changes
    // Metadata changes are needed to hear when cached data is confirmed by the server
    const unsubscribe = onSnapshot(docRef, { includeMetadataChanges: true }, (snapshot) => {
      // Never create a missing household here: offline, one that has not loaded
      // yet looks missing, and blank data would overwrite the real data.
      if (snapshot.exists()) {
        const data = withPendingEdits(snapshot.data());
        show(data);
        saveCopy(householdId, data);

        // Show the server's journal plus anything still stuck on this device
        const serverJournal = withoutSamples(data.journalEntries || {});
        const unsynced = unsyncedEntries(readJournal(journalKey(householdId)), serverJournal);
        const journal = mergeEntries(serverJournal, unsynced);
        setJournalEntriesState(journal);
        try { localStorage.setItem(journalKey(householdId), JSON.stringify(journal)); } catch (e) {}
        if (!journalRecovered && !snapshot.metadata.fromCache) {
          journalRecovered = true;
          if (Object.keys(unsynced).length > 0) updateFirebase({ journalEntries: unsynced });
        }

        // Handle incoming interactions
        if (data.lastInteraction) {
          const { type, sender, timestamp, payload } = data.lastInteraction;
          const isRecent = Date.now() - timestamp < 10000; // Sent within the last 10 seconds
          if (timestamp > lastInteractionTimestampRef.current) {
            lastInteractionTimestampRef.current = timestamp;
            setLastInteractionTimestamp(timestamp);
            // Only trigger if it was sent by the partner (or celebration for both) AND is recent
            if (isRecent && (sender !== activeUserRef.current || type === "PRAYER_CELEBRATION") && activeUserRef.current) {
              setInteractionPayload(payload || null);
              setPendingAnimationState(type);
              setTimeout(() => setPendingAnimationState(null), 4000);
            }
          }
        }
        
      }
    }, (error) => {
      console.error("Lost connection to household:", error);
      setSaveFailed(true);
    });

    return () => unsubscribe();
  }, [householdId]);

  // Utility to push updates to Firebase. Always a merge, so send only what changed.
  const updateFirebase = async (updates: any) => {
    if (!householdId) return;
    // Offline saves wait silently for a connection, so say so when one is slow
    const slow = setTimeout(() => setSaveFailed(true), SLOW_SAVE_MS);
    try {
      await setDoc(doc(db, "households", householdId), updates, { merge: true });
      setSaveFailed(false);
    } catch (e) {
      console.error("Error writing to Firebase:", e);
      setSaveFailed(true);
    } finally {
      clearTimeout(slow);
    }
  };

  // Balances move in the same save as the entry that moved them
  const followUp = (field: string, data: any, value: any) =>
    field === "financeTransactions"
      ? { liquidBalances: balancesAfter(data?.liquidBalances, data?.financeTransactions, value, data?.balanceSetAt) }
      : {};

  // Keep edits that are still being saved visible when an older server copy arrives
  const withPendingEdits = (serverData: any) => {
    const data = { ...serverData };
    for (const { household, field, date, apply } of pendingEdits.current) {
      if (household !== householdId) continue;
      const value = date ? { ...data[field], [date]: apply(data[field]?.[date]) } : apply(data[field]);
      Object.assign(data, { [field]: value, ...followUp(field, data, value) });
    }
    return data;
  };

  // Replay a list edit on the latest server copy, one at a time and in order
  const saveListEdit = (field: string, apply: ListChange<any> | null, date?: string) => {
    if (!householdId || !apply) return;
    const docRef = doc(db, "households", householdId);
    const edit: PendingEdit = { household: householdId, field, date, apply };
    pendingEdits.current = [...pendingEdits.current, edit];

    editQueue.current = editQueue.current.then(async () => {
      const slow = setTimeout(() => setSaveFailed(true), SLOW_SAVE_MS);
      for (;;) {
        try {
          await runTransaction(db, async (tx) => {
            const data = (await tx.get(docRef)).data();
            const current = data?.[field];
            const value = date ? { [date]: apply(current?.[date]) } : apply(current);
            tx.set(docRef, { [field]: value, ...followUp(field, data, value) }, { merge: true });
          });
          setSaveFailed(false);
          break;
        } catch (e: any) {
          const willRetry = ["unavailable", "deadline-exceeded", "aborted", "failed-precondition"].includes(e?.code);
          setSaveFailed(true);
          if (!willRetry) {
            console.error("Error writing to Firebase:", e);
            break;
          }
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
      clearTimeout(slow);
      pendingEdits.current = pendingEdits.current.filter(p => p !== edit);
    });
  };

  const saveListsByDate = (field: string, prev: Record<string, any[]>, next: Record<string, any[]>, emptyDay: any[] = []) => {
    for (const date of Object.keys(next)) {
      saveListEdit(field, listChange(prev[date] ?? emptyDay, next[date]), date);
    }
  };

  const saveMapChange = (field: string, prev: object, next: object) => {
    const patch = mapChange(prev, next);
    if (patch) updateFirebase({ [field]: patch });
  };

  const enterHousehold = ({ householdId: id, role }: Membership, movedFromPin?: string) => {
    const uid = auth().currentUser?.uid;
    if (!uid) return;
    // Bring along notes that only exist on this phone, but only from the same household
    if (movedFromPin) {
      try {
        const notes = mergeEntries(readJournal(journalKey(movedFromPin)), readJournal(journalKey(id)));
        localStorage.setItem(journalKey(id), JSON.stringify(notes));
      } catch (e) {}
    }
    saveMembership(uid, { householdId: id, role });
    localStorage.removeItem("bh_household_pin");
    localStorage.removeItem("bh_auth");
    localStorage.removeItem("bh_user");
    setLegacy(null);
    setActiveUserState(role);
    setHouseholdId(id);
  };

  const logout = async () => {
    await endSession();
    // Clear private data from the device, keeping notes that may not be uploaded and the old PIN login
    for (const key of Object.keys(localStorage)) {
      const keep = key.startsWith("bh_journal_entries") || ["bh_household_pin", "bh_auth", "bh_user"].includes(key);
      if (key.startsWith("bh_") && !keep) localStorage.removeItem(key);
    }
    window.location.assign("/login");
  };

  // State setters now write to Firebase directly.
  // We optionally update local state immediately for snappy UI, but onSnapshot handles it anyway.
  
  const setRelationshipMode = (mode: "TOGETHER" | "DISTANCE") => {
    setRelationshipModeState(mode);
    updateFirebase({ relationshipMode: mode });
  };

  const setHusbandTimezone = (tz: string) => {
    setHusbandTimezoneState(tz);
    updateFirebase({ husbandTimezone: tz });
  };
  const setWifeTimezone = (tz: string) => {
    setWifeTimezoneState(tz);
    updateFirebase({ wifeTimezone: tz });
  };

  const setHusbandName = (name: string) => {
    setHusbandNameState(name);
    updateFirebase({ husbandName: name });
  };
  const setWifeName = (name: string) => {
    setWifeNameState(name);
    updateFirebase({ wifeName: name });
  };

  const setHusbandPhoto = (photo: string | null) => {
    setHusbandPhotoState(photo);
    if (photo) {
      try { localStorage.setItem("bh_husband_photo", photo); } catch (e) {}
    } else {
      localStorage.removeItem("bh_husband_photo");
    }
    updateFirebase({ husbandPhoto: photo });
  };
  const setWifePhoto = (photo: string | null) => {
    setWifePhotoState(photo);
    if (photo) {
      try { localStorage.setItem("bh_wife_photo", photo); } catch (e) {}
    } else {
      localStorage.removeItem("bh_wife_photo");
    }
    updateFirebase({ wifePhoto: photo });
  };

  const clearPendingAnimation = () => {
    setPendingAnimationState(null);
  };

  const sendInteraction = (
    type: "HUG" | "KISS" | "TASK_ALERT" | "PRAYER_ALERT" | "PRAYER_COMPLETE" | "PRAYER_CELEBRATION" | "CARE_NOTE" | "PERIOD_START" | "PERIOD_END",
    payload?: string,
    target: "PARTNER" | "BOTH" = "PARTNER"
  ) => {
    const now = Date.now();
    const me = activeUser === "WIFE" ? "wife" : "husband", partnerKey = me === "wife" ? "husband" : "wife";
    updateFirebase({ 
      lastInteraction: {
        type,
        sender: activeUser,
        timestamp: now,
        payload: payload || null
      },
      // An answer always counts as later, even when the partner's phone clock runs ahead
      ...(isLove(type) ? {
        loveLast: { [me]: { kind: type, at: Math.max(now, (loveLast[partnerKey]?.at ?? 0) + 1), note: payload || null } },
        loveDays: { [format(now, "yyyy-MM-dd")]: { [me]: true } }
      } : {})
    });

    if (householdId) {
      const partner = activeUser === "HUSBAND" ? "WIFE" : "HUSBAND";
      const senderName = activeUser === "HUSBAND" ? husbandName : wifeName;
      const targetUser = target === "BOTH" ? "BOTH" : partner;

      let title = "BetterHalf Alert";
      let body = `${senderName} sent an update!`;

      if (type === "HUG") {
        title = `Warm Hug from ${senderName} 🤗💖`;
        body = payload 
          ? `${senderName}: "${payload}" 🫂✨` 
          : `${senderName} is wrapping you in a warm, tight hug from afar 🫂✨ "Thinking of you always!"`;
      } else if (type === "KISS") {
        title = `Sweet Kiss from ${senderName} 💋✨`;
        body = payload 
          ? `${senderName}: "${payload}" 😘💖` 
          : `${senderName} blew a sweet kiss straight to your heart 😘💖 "Mwah! Can't wait to see you."`;
      } else if (type === "PRAYER_ALERT") {
        title = "Prayer Reminder 🕌";
        if (reminderTone === "PLAYFUL") {
          body = `Hey love! ${senderName} is checking in: ${payload || "don't forget prayer!"} ✨🤍`;
        } else if (reminderTone === "DIRECT") {
          body = `${senderName}: ${payload || "Time for prayer"} 🕌`;
        } else {
          body = `Warm reminder from ${senderName}: ${payload || "Time for prayer"} 🌿`;
        }
      } else if (type === "PRAYER_COMPLETE") {
        title = "Prayer Completed ✅";
        body = payload || `${senderName} completed prayer!`;
      } else if (type === "PRAYER_CELEBRATION") {
        title = "Prayer Complete Together 🤍";
        body = payload || "Alhamdulillah! Prayer complete for both of you today!";
      } else if (type === "CARE_NOTE") {
        title = "Love Note 💌";
        body = payload || `${senderName} sent you some love 🤍`;
      } else if (type === "PERIOD_START") {
        title = "Cycle Update 🌸";
        body = payload || "Heads up — her cycle just started. She could use some extra care today 🤍";
      } else if (type === "PERIOD_END") {
        title = "Cycle Update 🌸";
        body = payload || "Her cycle has ended — prayer tracking resumes for her";
      } else if (type === "TASK_ALERT") {
        title = "New Task Assigned";
        body = `${senderName} assigned a task: ${payload || "Check tasks"}`;
      }

      authHeaders().then(headers => fetch("/api/push", {
        method: "POST",
        headers,
        body: JSON.stringify({
          householdId,
          targetUser,
          title,
          body
        })
      })).catch(err => console.error("Push notification error:", err));
    }
  };

  // A phone notification for a new chat message
  const messagePartner = (text: string, url = "/chat") => {
    if (!householdId) return;
    authHeaders().then(headers => fetch("/api/push", {
      method: "POST",
      headers,
      body: JSON.stringify({
        householdId,
        targetUser: activeUser === "HUSBAND" ? "WIFE" : "HUSBAND",
        title: activeUser === "HUSBAND" ? husbandName : wifeName,
        body: text.slice(0, 160),
        url
      })
    })).catch(err => console.error("Push notification error:", err));
  };

  const setReminderTone = (tone: "GENTLE" | "DIRECT" | "PLAYFUL") => {
    setReminderToneState(tone);
    localStorage.setItem("bh_reminder_tone", tone);
    updateFirebase({ reminderTone: tone });
  };

  const setMadhhab = (m: "STANDARD" | "HANAFI") => {
    setMadhhabState(m);
    localStorage.setItem("bh_madhhab", m);
    updateFirebase({ madhhab: m });
  };

  const setHusbandLocation = (loc: UserLocation) => {
    setHusbandLocationState(loc);
    setHusbandTimezoneState(loc.timezone);
    updateFirebase({ husbandLocation: loc, husbandTimezone: loc.timezone });
  };

  const setWifeLocation = (loc: UserLocation) => {
    setWifeLocationState(loc);
    setWifeTimezoneState(loc.timezone);
    updateFirebase({ wifeLocation: loc, wifeTimezone: loc.timezone });
  };

  const markPeriodStart = (dateStr?: string, timeStr?: string) => {
    let startTimestampStr = "";
    if (dateStr) {
      if (timeStr) {
        startTimestampStr = `${dateStr}T${timeStr}:00`;
      } else {
        startTimestampStr = `${dateStr}T00:00:00`;
      }
    } else {
      startTimestampStr = new Date().toISOString();
    }

    setPeriodActiveState(true);
    setPeriodStartDateState(startTimestampStr);
    setPeriodEndDateState(null);

    const newCycle: PeriodCycle = {
      id: "cycle_" + Date.now(),
      startDate: startTimestampStr,
      startTime: timeStr || undefined
    };
    const updatedCycles = [newCycle, ...periodCycles];
    setPeriodCyclesState(updatedCycles);

    updateFirebase({
      periodActive: true,
      periodStartDate: startTimestampStr,
      periodEndDate: null,
      periodCycles: updatedCycles
    });

    if (sharePeriodStatus) {
      sendInteraction(
        "PERIOD_START",
        "Heads up — her cycle just started. She could use some extra care today 🤍",
        "PARTNER"
      );
    }
  };

  const markPeriodEnd = (dateStr?: string, timeStr?: string) => {
    let endTimestampStr = "";
    if (dateStr) {
      if (timeStr) {
        endTimestampStr = `${dateStr}T${timeStr}:00`;
      } else {
        endTimestampStr = `${dateStr}T23:59:59`;
      }
    } else {
      endTimestampStr = new Date().toISOString();
    }

    setPeriodActiveState(false);
    setPeriodEndDateState(endTimestampStr);

    let updatedCycles = [...periodCycles];
    if (updatedCycles.length > 0 && !updatedCycles[0].endDate) {
      const startMs = new Date(updatedCycles[0].startDate).getTime();
      const endMs = new Date(endTimestampStr).getTime();
      const durationDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
      updatedCycles[0] = {
        ...updatedCycles[0],
        endDate: endTimestampStr,
        endTime: timeStr || undefined,
        durationDays
      };
      setPeriodCyclesState(updatedCycles);
    }

    updateFirebase({
      periodActive: false,
      periodEndDate: endTimestampStr,
      periodCycles: updatedCycles
    });

    if (sharePeriodStatus) {
      sendInteraction(
        "PERIOD_END",
        "Her cycle has ended — prayer tracking resumes for her",
        "PARTNER"
      );
    }
  };

  const updatePeriodCycle = (cycleId: string, updated: Partial<PeriodCycle>) => {
    const updatedCycles = periodCycles.map(c => {
      if (c.id === cycleId) {
        const merged = { ...c, ...updated };
        if (merged.startDate && merged.endDate) {
          const startMs = new Date(merged.startDate).getTime();
          const endMs = new Date(merged.endDate).getTime();
          merged.durationDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));
        }
        return merged;
      }
      return c;
    });

    setPeriodCyclesState(updatedCycles);

    // If active cycle start date was modified, update active start state
    const firstCycle = updatedCycles[0];
    if (firstCycle && firstCycle.id === cycleId && !firstCycle.endDate) {
      setPeriodStartDateState(firstCycle.startDate);
      updateFirebase({ periodStartDate: firstCycle.startDate, periodCycles: updatedCycles });
    } else {
      updateFirebase({ periodCycles: updatedCycles });
    }
  };

  const deletePeriodCycle = (cycleId: string) => {
    const updatedCycles = periodCycles.filter(c => c.id !== cycleId);
    setPeriodCyclesState(updatedCycles);

    // If the active cycle was deleted
    const wasActive = periodCycles[0]?.id === cycleId && !periodCycles[0]?.endDate;
    if (wasActive) {
      setPeriodActiveState(false);
      setPeriodStartDateState(null);
      updateFirebase({ periodActive: false, periodStartDate: null, periodCycles: updatedCycles });
    } else {
      updateFirebase({ periodCycles: updatedCycles });
    }
  };

  const addPastPeriodCycle = (cycleData: { startDate: string; startTime?: string; endDate: string; endTime?: string }) => {
    const startMs = new Date(cycleData.startDate).getTime();
    const endMs = new Date(cycleData.endDate).getTime();
    const durationDays = Math.max(1, Math.round((endMs - startMs) / (1000 * 60 * 60 * 24)));

    const newCycle: PeriodCycle = {
      id: "cycle_" + Date.now(),
      ...cycleData,
      durationDays
    };

    const updatedCycles = [newCycle, ...periodCycles].sort((a, b) => {
      return new Date(b.startDate).getTime() - new Date(a.startDate).getTime();
    });

    setPeriodCyclesState(updatedCycles);
    updateFirebase({ periodCycles: updatedCycles });
  };

  const setPeriodCycles = (cycles: PeriodCycle[]) => {
    setPeriodCyclesState(cycles);
    updateFirebase({ periodCycles: cycles });
  };

  const setSharePeriodStatus = (share: boolean) => {
    setSharePeriodStatusState(share);
    updateFirebase({ sharePeriodStatus: share });
  };

  const sendCareNote = (message: string) => {
    sendInteraction("CARE_NOTE", message, "PARTNER");
  };

  const setFastsAdjust = (n: number) => {
    setFastsAdjustState(n);
    updateFirebase({ fastsAdjust: n });
  };

  const setNextVisit = (visit: NextVisit | null) => {
    setNextVisitState(visit);
    updateFirebase({ nextVisit: visit });
  };

  const turnOnStudio = () => {
    setStudioOnState(true);
    updateFirebase({ studioOn: true });
  };

  const setAccountCurrency = (c: AccountCurrency) => {
    setAccountCurrencyState({ ...accountCurrency, ...c });
    updateFirebase({ accountCurrency: c });
  };

  const setPrayersByDate = (p: Record<string, Prayer[]>) => {
    setPrayersByDateState(p);
    localStorage.setItem("bh_prayers_by_date", JSON.stringify(p));
    saveListsByDate("prayersByDate", prayersByDate, p, initialPrayers);
  };
  
  const setTasks = (t: Task[]) => {
    setTasksState(t);
    localStorage.setItem("bh_tasks", JSON.stringify(t));
    saveListEdit("tasks", listChange(tasks, t));
  };
  
  const setPantryItems = (items: PantryItem[]) => {
    setPantryItemsState(items);
    saveListEdit("pantryItems", listChange(pantryItems, items));
  };

  const setWorkoutsByDate = (workouts: Record<string, Workout[]>) => {
    setWorkoutsByDateState(workouts);
    saveListsByDate("workoutsByDate", workoutsByDate, workouts);
  };

  const setNutritionByDate = (nutrition: Record<string, NutritionDay>) => {
    setNutritionByDateState(nutrition);
    saveMapChange("nutritionByDate", nutritionByDate, nutrition);
  };

  const setCallsByDate = (calls: Record<string, CallLog[]>) => {
    setCallsByDateState(calls);
    saveListsByDate("callsByDate", callsByDate, calls);
  };

  const setVaultRecords = (records: VaultRecord[]) => {
    setVaultRecordsState(records);
    saveListEdit("vaultRecords", listChange(vaultRecords, records));
  };

  const setHealthProfiles = (profiles: { husband: HealthProfile; wife: HealthProfile }) => {
    setHealthProfilesState(profiles);
    saveMapChange("healthProfiles", healthProfiles, profiles);
  };

  const setDoctorVisits = (visits: DoctorVisit[]) => {
    setDoctorVisitsState(visits);
    saveListEdit("doctorVisits", listChange(doctorVisits, visits));
  };

  const setFinanceTransactions = (transactions: FinanceTransaction[]) => {
    setFinanceTransactionsState(transactions);
    setLiquidBalancesState(balancesAfter(liquidBalances, financeTransactions, transactions, balanceSetAt));
    saveListEdit("financeTransactions", listChange(financeTransactions, transactions));
  };

  const setAccountBalance = (account: Account, amount: number) => {
    const set = { at: Date.now(), date: format(new Date(), "yyyy-MM-dd") };
    setLiquidBalancesState({ ...liquidBalances, [account]: amount });
    setBalanceSetAtState({ ...balanceSetAt, [account]: set });
    updateFirebase({ liquidBalances: { [account]: amount }, balanceSetAt: { [account]: set } });
  };

  const setCycleSettings = (settings: CycleSettings) => {
    setCycleSettingsState(settings);
    try { localStorage.setItem("bh_cycle_settings", JSON.stringify(settings)); } catch (e) {}
    updateFirebase({ cycleSettings: settings });
  };

  const logDailyFertility = (date: string, log: Partial<OvulationLog>) => {
    const current = ovulationLogs[date] || { date };
    const updated = {
      ...ovulationLogs,
      [date]: { ...current, ...log }
    };
    setOvulationLogsState(updated);
    try { localStorage.setItem("bh_ovulation_logs", JSON.stringify(updated)); } catch (e) {}
    saveMapChange("ovulationLogs", ovulationLogs, updated);
  };

  const deleteDailyFertility = (date: string) => {
    const updated = { ...ovulationLogs };
    delete updated[date];
    setOvulationLogsState(updated);
    try { localStorage.setItem("bh_ovulation_logs", JSON.stringify(updated)); } catch (e) {}
    saveMapChange("ovulationLogs", ovulationLogs, updated);
  };

  const setRelationshipStartDate = (date: string) => {
    setRelationshipStartDateState(date);
    try { localStorage.setItem("bh_relationship_start", date); } catch (e) {}
    updateFirebase({ relationshipStartDate: date });
  };

  const setMyAnswer = (questionId: string, answer: string | undefined) => {
    const mine = activeUserRef.current === "HUSBAND" ? "husbandAnswer" : "wifeAnswer";
    const timestamp = Date.now();
    const updated = {
      ...coupleDailyAnswers,
      [questionId]: { ...coupleDailyAnswers[questionId], questionId, [mine]: answer, timestamp }
    };
    setCoupleDailyAnswersState(updated);
    try { localStorage.setItem("bh_couple_answers", JSON.stringify(updated)); } catch (e) {}
    updateFirebase({ coupleDailyAnswers: { [questionId]: { questionId, [mine]: answer ?? deleteField(), timestamp } } });
  };

  const submitCoupleDailyAnswer = (questionId: string, answer: string) => setMyAnswer(questionId, answer);
  const undoCoupleDailyAnswer = (questionId: string) => setMyAnswer(questionId, undefined);

  const saveJournalEntry = (date: string, entry: Partial<SingleJournalEntry>) => {
    const isHusband = activeUserRef.current === "HUSBAND";
    const dayEntry = journalEntries[date] || { date };
    const existingUserEntry = isHusband ? dayEntry.husband : dayEntry.wife;
    const updatedUserEntry: SingleJournalEntry = {
      mood: entry.mood || existingUserEntry?.mood || "IN_LOVE",
      text: entry.text !== undefined ? entry.text : (existingUserEntry?.text || ""),
      timestamp: Date.now(),
      tags: entry.tags || existingUserEntry?.tags || [],
      photo: entry.photo !== undefined ? entry.photo : existingUserEntry?.photo,
      spicyScore: entry.spicyScore !== undefined ? entry.spicyScore : existingUserEntry?.spicyScore,
    };

    const updatedDay: JournalDayEntry = {
      ...dayEntry,
      [isHusband ? "husband" : "wife"]: updatedUserEntry,
    };

    const updatedAll = {
      ...journalEntries,
      [date]: updatedDay
    };

    setJournalEntriesState(updatedAll);
    if (householdId) try { localStorage.setItem(journalKey(householdId), JSON.stringify(updatedAll)); } catch (e) {}
    // Only my own note, so my partner's can never be overwritten
    const person = isHusband ? "husband" : "wife";
    updateFirebase({ journalEntries: { [date]: { date, [person]: updatedUserEntry } } });
  };

  const reactToJournalEntry = (date: string, reactionEmoji: string) => {
    const isHusband = activeUserRef.current === "HUSBAND";
    const dayEntry = journalEntries[date] || { date };
    const currentReactions = dayEntry.reactions || {};
    const updatedDay: JournalDayEntry = {
      ...dayEntry,
      reactions: {
        ...currentReactions,
        [isHusband ? "husband" : "wife"]: reactionEmoji
      }
    };
    const updatedAll = {
      ...journalEntries,
      [date]: updatedDay
    };
    setJournalEntriesState(updatedAll);
    if (householdId) try { localStorage.setItem(journalKey(householdId), JSON.stringify(updatedAll)); } catch (e) {}
    updateFirebase({ journalEntries: { [date]: { date, reactions: { [isHusband ? "husband" : "wife"]: reactionEmoji } } } });
    sendInteraction("KISS", `Reacted ${reactionEmoji} to your diary entry!`, "PARTNER");
  };

  if (!isMounted || !authReady) return <Splash />;

  return (
    <GlobalContext.Provider value={{
      isAuthenticated, uid, legacy, enterHousehold, logout,
      activeUser,
      relationshipMode, setRelationshipMode,
      relationshipStartDate, setRelationshipStartDate,
      coupleDailyAnswers, submitCoupleDailyAnswer, undoCoupleDailyAnswer,
      journalEntries, saveJournalEntry, reactToJournalEntry,
      husbandTimezone, setHusbandTimezone,
      wifeTimezone, setWifeTimezone,
      husbandLocation, setHusbandLocation,
      wifeLocation, setWifeLocation,
      husbandName, setHusbandName,
      wifeName, setWifeName,
      husbandPhoto, setHusbandPhoto,
      wifePhoto, setWifePhoto,
      pendingAnimation, interactionPayload, sendInteraction, messagePartner, clearPendingAnimation,
      hasHusbandPush, hasWifePush,
      reminderTone, setReminderTone,
      madhhab, setMadhhab,
      periodActive, periodStartDate, periodEndDate, periodCycles, setPeriodCycles, sharePeriodStatus,
      cycleSettings, setCycleSettings,
      ovulationLogs, logDailyFertility, deleteDailyFertility,
      markPeriodStart, markPeriodEnd, updatePeriodCycle, deletePeriodCycle, addPastPeriodCycle, setSharePeriodStatus, sendCareNote,
      currencies: { husband: accountCurrency.husband ?? currency, wife: accountCurrency.wife ?? currency }, accountCurrency, setAccountCurrency,
      studioOn, turnOnStudio, fastsAdjust, setFastsAdjust,
      loveLast, loveDays, nextVisit, setNextVisit,
      householdId,
      globalSelectedDate, setGlobalSelectedDate,
      prayersByDate, setPrayersByDate,
      tasks, setTasks,
      pantryItems, setPantryItems,
      workoutsByDate, setWorkoutsByDate,
      nutritionByDate, setNutritionByDate,
      callsByDate, setCallsByDate,
      vaultRecords, setVaultRecords,
      healthProfiles, setHealthProfiles,
      doctorVisits, setDoctorVisits,
      financeTransactions, setFinanceTransactions,
      liquidBalances, balanceSetAt, setAccountBalance
    }}>
      {children}
      {saveFailed && isAuthenticated && (
        <div role="status" className="fixed inset-x-4 bottom-24 z-[60] mx-auto max-w-sm rounded-xl bg-ink px-4 py-3 text-center text-xs font-semibold text-white">
          Your last change isn&apos;t saved yet. Check your connection and keep the app open.
        </div>
      )}
    </GlobalContext.Provider>
  );
}

export function useGlobal() {
  const context = useContext(GlobalContext);
  if (context === undefined) {
    throw new Error("useGlobal must be used within a GlobalProvider");
  }
  return context;
}
