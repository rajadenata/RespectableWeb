import { notFound, redirect } from "next/navigation";
import {
  getSiteContext,
  publicFetch,
  PublicNotFoundError,
  PublicRedirectError,
  type PageMeta,
  type SiteInfo,
} from "./public-api";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export async function resolveSlug(searchParams?: SearchParams) {
  try {
    return await getSiteContext(searchParams);
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export async function loadSite(searchParams?: SearchParams): Promise<SiteInfo> {
  const resolved = await resolveSlug(searchParams);
  try {
    return (await publicFetch<SiteInfo>(`/websites/${resolved.slug}`)).data;
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export async function loadList<T>(path: string): Promise<{ rows: T[]; meta?: PageMeta }> {
  try {
    const result = await publicFetch<T[]>(path);
    return { rows: result.data, meta: result.meta };
  } catch (error) {
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export async function loadDetail<T>(path: string, redirectPath: (slug: string) => string): Promise<T> {
  try {
    const result = await publicFetch<T>(path);
    return result.data;
  } catch (error) {
    if (error instanceof PublicRedirectError) redirect(redirectPath(error.redirectTo));
    if (error instanceof PublicNotFoundError) notFound();
    throw error;
  }
}

export function stringParam(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export function positivePage(value: string | string[] | undefined): number {
  const parsed = Number(stringParam(value));
  return Number.isFinite(parsed) && parsed >= 1 ? Math.floor(parsed) : 1;
}
