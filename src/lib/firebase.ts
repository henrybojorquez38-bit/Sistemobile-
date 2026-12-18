import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from "firebase/auth";
import { doc, getDocFromServer, getFirestore } from "firebase/firestore";
import { getMessaging, getToken, isSupported, onMessage } from "firebase/messaging";
import firebaseConfig from "../../firebase-applet-config.json";

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

export enum OperationType {
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
  LIST = "list",
  GET = "get",
  WRITE = "write",
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: Array<{
      providerId?: string | null;
      email?: string | null;
    }>;
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error("Firestore Error: ", JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, "test", "connection"));
  } catch (error) {
    if (error instanceof Error && error.message.includes("the client is offline")) {
      console.error("Verifica tu configuración de Firebase: el cliente está sin conexión.");
    }
  }
}
void testConnection();

export async function signInWithGooglePopup() {
  return await signInWithPopup(auth, googleProvider);
}

export async function signOutGoogle() {
  return await signOut(auth);
}

export async function requestMessagingSubscription(): Promise<{
  permission: NotificationPermission | "unsupported";
  fcmToken?: string;
}> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return { permission: "unsupported" };
  }

  let permission: NotificationPermission = Notification.permission;
  if (permission === "default") {
    permission = await Notification.requestPermission();
  }

  if (permission !== "granted") {
    return { permission };
  }

  try {
    const supported = await isSupported();
    if (!supported) {
      return { permission };
    }
    const messaging = getMessaging(app);
    const registration =
      "serviceWorker" in navigator
        ? await navigator.serviceWorker.register("/firebase-messaging-sw.js")
        : undefined;
    const vapidKey = (import.meta as unknown as { env?: Record<string, string> }).env?.VITE_FIREBASE_VAPID_KEY;
    if (registration && vapidKey) {
      const fcmToken = await getToken(messaging, {
        vapidKey,
        serviceWorkerRegistration: registration,
      });
      return { permission, fcmToken };
    }
    return { permission };
  } catch {
    return { permission };
  }
}

export async function subscribeForegroundMessaging(
  onPayload: (title: string, body: string) => void
): Promise<() => void> {
  try {
    const supported = await isSupported();
    if (!supported) return () => {};
    const messaging = getMessaging(app);
    return onMessage(messaging, (payload) => {
      const title = payload.notification?.title || "Sistemobile · msncorreodigital";
      const body = payload.notification?.body || "Actualización recibida desde la nube.";
      onPayload(title, body);
    });
  } catch {
    return () => {};
  }
}

