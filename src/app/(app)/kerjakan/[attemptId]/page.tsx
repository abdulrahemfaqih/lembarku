import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PracticeWorkspace } from "@/components/practice-workspace";
import { getAttemptWorkspaceForUser } from "@/lib/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Kerjakan Soal",
};

export default async function KerjakanPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const session = await requireSession();
  const { attemptId } = await params;
  const data = await getAttemptWorkspaceForUser(session.userId, attemptId);

  if (!data) {
    notFound();
  }

  // Jika percobaan sudah diselesaikan, arahkan ke mode review supaya jawaban tetap terkunci.
  if (data.attempt.finishedAt) {
    redirect(`/review/${data.attempt.id}`);
  }

  return <PracticeWorkspace userId={session.userId} data={data} />;
}
