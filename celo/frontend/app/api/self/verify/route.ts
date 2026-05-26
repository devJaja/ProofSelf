import { NextRequest, NextResponse } from "next/server";
import { SelfBackendVerifier, AllIds, DefaultConfigStore } from "@selfxyz/core";

// Reuse a single verifier instance across requests
const verifier = new SelfBackendVerifier(
  "proofself-growth",                                    // scope — must match SelfAppBuilder
  `${process.env.NEXT_PUBLIC_APP_URL}/api/self/verify`,  // this endpoint's public URL
  false,                                                 // false = production (real passports)
  AllIds,
  new DefaultConfigStore({ minimumAge: 18 }),
  "hex"                                                  // userIdentifierType matches userId: address
);

export async function POST(req: NextRequest) {
  try {
    const { attestationId, proof, publicSignals, userContextData } = await req.json();

    if (!proof || !publicSignals || !attestationId || !userContextData) {
      return NextResponse.json({ status: "error", result: false, reason: "Missing fields" }, { status: 400 });
    }

    const result = await verifier.verify(attestationId, proof, publicSignals, userContextData);

    if (result.isValidDetails.isValid) {
      return NextResponse.json({ status: "success", result: true });
    }

    return NextResponse.json({
      status: "error",
      result: false,
      reason: "Verification failed",
      details: result.isValidDetails,
    });
  } catch (err) {
    console.error("Self verify error:", err);
    return NextResponse.json({
      status: "error",
      result: false,
      reason: err instanceof Error ? err.message : "Unknown error",
    });
  }
}
