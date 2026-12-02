import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { User } from 'firebase/auth';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  EstateMemberRecord,
  EstateProfile,
  FertilizerRecord,
  MasterBlock,
  WorkPlanRecord,
} from '../types/estate';

function safeId(prefix: string, raw?: string): string {
  const cleaned = (raw || `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, 96);
  return `${prefix}-${cleaned}`.slice(0, 120);
}

export async function ensureUserAndEstate(user: User, estate: EstateProfile): Promise<string> {
  const userPath = `users/${user.uid}`;
  const estateId = safeId('estate', user.uid.slice(0, 28));
  const estatePath = `estates/${estateId}`;

  try {
    const userSnap = await getDoc(doc(db, 'users', user.uid));
    if (!userSnap.exists()) {
      await setDoc(doc(db, 'users', user.uid), {
        uid: user.uid,
        email: (user.email || 'user@estate.local').slice(0, 200),
        displayName: (user.displayName || 'Estate Manager').slice(0, 120),
        role: 'estate_manager',
        estateName: estate.name.slice(0, 120),
        region: estate.region.slice(0, 80),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const estateSnap = await getDoc(doc(db, 'estates', estateId));
    if (!estateSnap.exists()) {
      await setDoc(doc(db, 'estates', estateId), {
        ownerId: user.uid,
        name: estate.name.slice(0, 120),
        code: estate.code.slice(0, 32),
        region: estate.region.slice(0, 80),
        totalHa: estate.totalHa,
        afdelingCount: estate.afdelingCount,
        blockCount: estate.blockCount,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, estatePath);
  }

  return estateId;
}

export async function saveBlockToFirestore(
  user: User,
  estateId: string,
  block: MasterBlock
): Promise<void> {
  const blockId = safeId('blk', block.code.toLowerCase());
  const path = `estates/${estateId}/blocks/${blockId}`;
  try {
    await setDoc(doc(db, 'estates', estateId, 'blocks', blockId), {
      ownerId: user.uid,
      estateId,
      code: block.code.slice(0, 32),
      afdeling: block.afdeling,
      areaHa: Number(block.areaHa),
      plantingYear: Number(block.plantingYear),
      palms: Number(block.palms),
      budgetTonHa: Number(block.budgetTonHa),
      actualTonHa: Number(block.actualTonHa),
      bjr: Number(block.bjr),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteBlockFromFirestore(
  estateId: string,
  blockCode: string
): Promise<void> {
  const blockId = safeId('blk', blockCode.toLowerCase());
  const path = `estates/${estateId}/blocks/${blockId}`;
  try {
    await deleteDoc(doc(db, 'estates', estateId, 'blocks', blockId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveFertilizerLogToFirestore(
  user: User,
  estateId: string,
  record: FertilizerRecord
): Promise<void> {
  const logId = safeId('fert', record.id);
  const path = `estates/${estateId}/fertilizerLogs/${logId}`;
  try {
    await setDoc(doc(db, 'estates', estateId, 'fertilizerLogs', logId), {
      ownerId: user.uid,
      estateId,
      year: Number(record.year),
      month: Number(record.month),
      afdeling: record.afdeling,
      blockCode: record.blockCode.slice(0, 32),
      fertilizerType: record.fertilizerType,
      programTon: Number(record.programTon),
      actualTon: Number(record.actualTon),
      rotation: record.rotation.slice(0, 24),
      status: record.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveWorkPlanToFirestore(
  user: User,
  estateId: string,
  plan: WorkPlanRecord
): Promise<void> {
  const planId = safeId('wp', plan.id);
  const path = `estates/${estateId}/workPlans/${planId}`;
  try {
    await setDoc(doc(db, 'estates', estateId, 'workPlans', planId), {
      ownerId: user.uid,
      estateId,
      planType: plan.planType,
      year: Number(plan.year),
      month: Number(plan.month),
      date: plan.date.slice(0, 20),
      afdeling: plan.afdeling,
      activity: plan.activity.slice(0, 120),
      unit: plan.unit.slice(0, 24),
      targetVolume: Number(plan.targetVolume),
      actualVolume: Number(plan.actualVolume),
      budgetRp: Number(plan.budgetRp),
      actualRp: Number(plan.actualRp),
      status: plan.status,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function saveMemberToFirestore(
  user: User,
  estateId: string,
  member: EstateMemberRecord
): Promise<void> {
  const memberId = safeId('mem', member.id);
  const path = `estates/${estateId}/members/${memberId}`;
  try {
    await setDoc(doc(db, 'estates', estateId, 'members', memberId), {
      ownerId: user.uid,
      estateId,
      name: member.name.slice(0, 120),
      email: member.email.slice(0, 200),
      role: member.role,
      afdeling: member.afdeling,
      active: Boolean(member.active),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeEstateSubcollections(
  uid: string,
  estateId: string,
  handlers: {
    onBlocks: (blocks: MasterBlock[]) => void;
    onFertilizerLogs: (logs: FertilizerRecord[]) => void;
    onWorkPlans: (plans: WorkPlanRecord[]) => void;
    onMembers: (members: EstateMemberRecord[]) => void;
  }
): () => void {
  const blocksPath = `estates/${estateId}/blocks`;
  const fertPath = `estates/${estateId}/fertilizerLogs`;
  const plansPath = `estates/${estateId}/workPlans`;
  const membersPath = `estates/${estateId}/members`;

  const unsubBlocks = onSnapshot(
    query(collection(db, 'estates', estateId, 'blocks'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.empty) return;
      const docs: MasterBlock[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          code: data.code,
          afdeling: data.afdeling,
          areaHa: Number(data.areaHa),
          plantingYear: Number(data.plantingYear),
          palms: Number(data.palms),
          budgetTonHa: Number(data.budgetTonHa),
          actualTonHa: Number(data.actualTonHa),
          lastYearTonHa: null,
          bjr: Number(data.bjr),
          fertilizerStatus: 'Sebagian',
        };
      });
      handlers.onBlocks(docs);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, blocksPath)
  );

  const unsubFert = onSnapshot(
    query(collection(db, 'estates', estateId, 'fertilizerLogs'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.empty) return;
      const docs: FertilizerRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          year: Number(data.year),
          month: Number(data.month),
          afdeling: data.afdeling,
          blockCode: data.blockCode,
          fertilizerType: data.fertilizerType,
          programTon: Number(data.programTon),
          actualTon: Number(data.actualTon),
          rotation: data.rotation,
          status: data.status,
        };
      });
      handlers.onFertilizerLogs(docs);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, fertPath)
  );

  const unsubPlans = onSnapshot(
    query(collection(db, 'estates', estateId, 'workPlans'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.empty) return;
      const docs: WorkPlanRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          planType: data.planType,
          year: Number(data.year),
          month: Number(data.month),
          date: data.date,
          afdeling: data.afdeling,
          activity: data.activity,
          unit: data.unit,
          targetVolume: Number(data.targetVolume),
          actualVolume: Number(data.actualVolume),
          budgetRp: Number(data.budgetRp),
          actualRp: Number(data.actualRp),
          status: data.status,
        };
      });
      handlers.onWorkPlans(docs);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, plansPath)
  );

  const unsubMembers = onSnapshot(
    query(collection(db, 'estates', estateId, 'members'), where('ownerId', '==', uid)),
    (snap) => {
      if (snap.empty) return;
      const docs: EstateMemberRecord[] = snap.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: data.name,
          email: data.email,
          role: data.role,
          afdeling: data.afdeling,
          active: Boolean(data.active),
        };
      });
      handlers.onMembers(docs);
    },
    (error) => handleFirestoreError(error, OperationType.LIST, membersPath)
  );

  return () => {
    unsubBlocks();
    unsubFert();
    unsubPlans();
    unsubMembers();
  };
}
