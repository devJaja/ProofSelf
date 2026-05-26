"use client";

import { useState, useEffect } from "react";
import { useAccount } from "wagmi";
import { SelfQRcodeWrapper, SelfAppBuilder, type SelfApp } from "@selfxyz/qrcode";

export function SelfVerification() {
  const { address } = useAccount();
  const [selfApp, setSelfApp] = useState<SelfApp | null>(null);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!address) return;
    try {
      const app = new SelfAppBuilder({
        version: 2,
        appName: "ProofSelf",
        scope: "proofself-growth",
        endpoint: `${process.env.NEXT_PUBLIC_APP_URL || ""}/api/self/verify`,
        endpointType: "https",
        userId: address,
        userIdType: "hex",
        disclosures: {
          // Only request humanity proof — no PII needed
          minimumAge: 18,
        },
      }).build();
      setSelfApp(app);
    } catch (e) {
      setError("Failed to initialize Self verification.");
      console.error(e);
    }
  }, [address]);

  if (!address) return (
    <div className="text-center py-10">
      <p className="text-gray-500 text-sm">Connect your wallet to verify your humanity.</p>
    </div>
  );

  if (verified) return (
    <div className="bg-green-950/40 border border-green-700/40 rounded-2xl p-6 text-center">
      <p className="text-4xl mb-3">✅</p>
      <p className="text-green-400 font-semibold text-sm">Human verified!</p>
      <p className="text-gray-500 text-xs mt-1">Your Self human checkmark is active.</p>
    </div>
  );

  return (
    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
      <div>
        <p className="text-sm font-semibold text-white">🪪 Self Human Verification</p>
        <p className="text-xs text-gray-500 mt-1">
          Prove you're human using your passport and the Self app.
          No personal data leaves your device — only a ZK proof is submitted.
        </p>
      </div>

      <div className="flex flex-col items-center gap-3">
        {selfApp ? (
          <SelfQRcodeWrapper
            selfApp={selfApp}
            onSuccess={() => setVerified(true)}
            onError={() => setError("Verification failed. Please try again.")}
          />
        ) : (
          <div className="w-48 h-48 bg-gray-800 rounded-xl animate-pulse" />
        )}
        <p className="text-xs text-gray-600 text-center max-w-xs">
          Scan with the{" "}
          <a href="https://self.xyz" target="_blank" rel="noopener noreferrer"
            className="text-green-400 underline underline-offset-2">Self app</a>
          {" "}and tap your passport's NFC chip.
        </p>
      </div>

      {error && <p className="text-xs text-red-400 text-center">{error}</p>}

      <div className="bg-gray-800/50 rounded-xl p-3">
        <p className="text-xs text-gray-500 font-medium mb-1">Why verify?</p>
        <ul className="text-xs text-gray-600 space-y-0.5">
          <li>• Earns a Self human checkmark on your profile</li>
          <li>• Boosts your Proof of Ship score</li>
          <li>• Sybil-resistant — one human, one identity</li>
        </ul>
      </div>
    </div>
  );
}
