import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReviewWorkspace } from "@/components/review-workspace";
import { getAttemptWorkspaceForUser } from "@/lib/queries";
import { requireSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Review Jawaban",
};

export default async function ReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ attemptId: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const session = await requireSession();
  const { attemptId } = await params;
  const query = await searchParams;
  const data = await getAttemptWorkspaceForUser(session.userId, attemptId);

  if (!data) {
    notFound();
  }

  const parsedQ = query.q ? Number(query.q) : undefined;
  const initialQuestionParam =
    parsedQ !== undefined && Number.isInteger(parsedQ) && parsedQ >= 1
      ? parsedQ
      : undefined;

  return (
    <ReviewWorkspace
      userId={session.userId}
      data={data}
      initialQuestionParam={initialQuestionParam}
    />
  );
}
