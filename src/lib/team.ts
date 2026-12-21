import "server-only";
import { query, queryOne } from "./db";

export type TeamMember = {
  id: number;
  name: string;
  designation: string;
  department: string | null;
  bio: string | null;
  photo: string | null;
  email: string | null;
  phone: string | null;
  linkedin: string | null;
  sort_order: number;
  is_featured: number;
  status: "draft" | "published";
  created_at: Date;
  updated_at: Date;
};

export async function listPublishedTeam() {
  return query<TeamMember>(
    "SELECT * FROM team_members WHERE status = 'published' ORDER BY is_featured DESC, sort_order ASC, name ASC",
  );
}

export async function adminListTeam() {
  return query<TeamMember>("SELECT * FROM team_members ORDER BY sort_order ASC, name ASC");
}

export async function getTeamMember(id: number) {
  return queryOne<TeamMember>("SELECT * FROM team_members WHERE id = ?", [id]);
}
