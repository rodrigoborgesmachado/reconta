import { useMemo } from "react";
import { useChat } from "../state";
import { cleanAnalysisWords } from "../core/editorial";
import { retrospectiveScope } from "../core/retrospective";

export function useRetrospective() {
  const { analysis, wrappedYears, storySettings, filters, wrappedPerson } =
    useChat();
  return useMemo(() => {
    if (!analysis) return null;
    const scope = retrospectiveScope(
      analysis,
      wrappedYears,
      storySettings.year,
    );
    const people = [
      ...new Set(
        [analysis, ...Object.values(wrappedYears)].flatMap((a) =>
          a.people.map((p) => p.name),
        ),
      ),
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));
    return {
      ...scope,
      analysis: cleanAnalysisWords(scope.analysis, filters),
      people,
      person: people.includes(wrappedPerson) ? wrappedPerson : "",
    };
  }, [analysis, wrappedYears, storySettings.year, filters, wrappedPerson]);
}
