import type { PublicFoundPerson } from "./types";

const DEFAULT_FOUND_PEOPLE_API_URL = "https://bot-production-ed0b.up.railway.app/api/v1/found-people";
const MAX_PAGES = 50;

type FoundPeopleApiPerson = {
  fullName: string;
  relevantInfo: string | null;
  sourceUrl: string;
};

type FoundPeopleApiResponse = {
  data?: FoundPeopleApiPerson[];
  pagination?: {
    page: number;
    totalPages: number;
  };
};

export async function getPersonasEncontradasPublicas(): Promise<PublicFoundPerson[]> {
  const apiUrl = process.env.FOUND_PEOPLE_BOT_PUBLIC_API_URL ?? DEFAULT_FOUND_PEOPLE_API_URL;
  const persons: PublicFoundPerson[] = [];

  try {
    for (let page = 1; page <= MAX_PAGES; page += 1) {
      const url = new URL(apiUrl);
      url.searchParams.set("page", String(page));
      url.searchParams.set("pageSize", "10");

      const response = await fetch(url, { next: { revalidate: 60 } });
      if (!response.ok) {
        console.error("found_people_bot_api:", response.status);
        return persons;
      }

      const body = (await response.json().catch(() => ({}))) as FoundPeopleApiResponse;
      persons.push(...(body.data ?? []).map((person) => ({
        fullName: person.fullName,
        relevantInfo: person.relevantInfo,
        sourceUrl: person.sourceUrl,
      })));

      const totalPages = body.pagination?.totalPages ?? page;
      if (page >= totalPages) break;
    }
  } catch (error) {
    console.error("found_people_bot_api threw:", error);
  }

  return persons;
}
