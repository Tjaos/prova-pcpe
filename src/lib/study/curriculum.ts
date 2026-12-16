import type { SupabaseClient } from "@supabase/supabase-js";
import type { TargetRole } from "@/lib/roles";

type TopicRow = {
  id: string;
  subject_id: string;
  slug: string;
  name: string;
  markdown: string | null;
  status: string;
  code: string | null;
};

type SubjectRow = {
  id: string;
  name: string;
  slug: string;
  sort_order: number;
};

export type CurriculumEntry = {
  topic: TopicRow;
  subject: SubjectRow;
};

export async function getCurriculum(
  supabase: SupabaseClient,
  role: TargetRole,
): Promise<{ entries: CurriculumEntry[]; error: string | null }> {
  const { data: roleTopics, error: roleTopicsError } = await supabase
    .from("role_topics")
    .select("topic_id")
    .eq("role", role);
  if (roleTopicsError) {
    console.error("Unable to load role topics", {
      code: roleTopicsError.code,
      message: roleTopicsError.message,
      details: roleTopicsError.details,
      hint: roleTopicsError.hint,
    });
    return { entries: [], error: "Não foi possível carregar o programa do cargo." };
  }

  const topicIds = (roleTopics ?? []).map((row) => row.topic_id as string);
  if (topicIds.length === 0) return { entries: [], error: null };

  const { data: topics, error: topicsError } = await supabase
    .from("topics")
    .select("id,subject_id,slug,name,markdown,status,code")
    .in("id", topicIds);
  if (topicsError) {
    console.error("Unable to load syllabus topics", {
      code: topicsError.code,
      message: topicsError.message,
      details: topicsError.details,
      hint: topicsError.hint,
    });
    return { entries: [], error: "Não foi possível carregar os conteúdos do edital." };
  }

  const topicRows = (topics ?? []) as TopicRow[];
  const subjectIds = [...new Set(topicRows.map((topic) => topic.subject_id))];
  if (subjectIds.length === 0) return { entries: [], error: null };

  const { data: subjects, error: subjectsError } = await supabase
    .from("subjects")
    .select("id,name,slug,sort_order")
    .in("id", subjectIds);
  if (subjectsError) {
    console.error("Unable to load syllabus subjects", {
      code: subjectsError.code,
      message: subjectsError.message,
      details: subjectsError.details,
      hint: subjectsError.hint,
    });
    return { entries: [], error: "Não foi possível carregar as disciplinas do edital." };
  }

  const subjectById = new Map(
    ((subjects ?? []) as SubjectRow[]).map((subject) => [subject.id, subject]),
  );
  const entries = topicRows
    .flatMap((topic) => {
      const subject = subjectById.get(topic.subject_id);
      return subject ? [{ topic, subject }] : [];
    })
    .sort(
      (left, right) =>
        left.subject.sort_order - right.subject.sort_order ||
        left.subject.name.localeCompare(right.subject.name, "pt-BR"),
    );

  return { entries, error: null };
}
