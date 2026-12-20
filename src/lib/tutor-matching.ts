type TutorMatchProfile = {
  subjects: string[];
  area: string;
};

type RequestMatchProfile = {
  subject: string;
  mode: "HOME" | "ONLINE";

  parent: {
    city: string;
    address: string;
  };
};

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

export function tutorMatches(
  tutor: TutorMatchProfile,
  request: RequestMatchProfile
) {
  const subject = normalize(request.subject);

  const subjectMatches = tutor.subjects.some(
    (item) => normalize(item) === subject
  );

  if (!subjectMatches) {
    return false;
  }

  // Online requests do not require a local area match.
  if (request.mode === "ONLINE") {
    return true;
  }

  const city = normalize(request.parent.city);

  const address = normalize(request.parent.address);

  const areas = tutor.area
    .split(/[,;]/)
    .map(normalize)
    .filter(Boolean);

  return areas.some((area) => {
    if (area === city) {
      return true;
    }

    const escaped = area.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    return new RegExp(
      `(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`,
      "u"
    ).test(address);
  });
}
