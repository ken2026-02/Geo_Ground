import type { AppSettings, DerivedControlPoint } from "../../types/domain";

export function filterBySearchRadius(points: DerivedControlPoint[], settings: AppSettings) {
  return points.map((point) =>
    point.distanceFromPile > settings.searchRadius
      ? { ...point, excluded: true, exclusionReason: "Outside search radius." }
      : point
  );
}

export function filterByDominantDomain(points: DerivedControlPoint[], settings: AppSettings) {
  if (!settings.geologicalDomainGrouping) return points;
  const domains = points.map((point) => point.domain).filter((domain): domain is string => Boolean(domain));
  if (!domains.length) return points;
  const dominantDomain = domains
    .map((domain) => ({ domain, count: domains.filter((candidate) => candidate === domain).length }))
    .sort((a, b) => b.count - a.count)[0].domain;
  return points.map((point) =>
    point.domain && point.domain !== dominantDomain
      ? { ...point, excluded: true, exclusionReason: `Excluded by domain filter. Dominant prediction domain is ${dominantDomain}.` }
      : point
  );
}
