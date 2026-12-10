import type { IndicatorKey } from "@/data";

const SECTIONS: {
  label: string;
  measures: { key: IndicatorKey; name: string }[]
}[] = [
    {
      label: "AI Use",
      measures: [
        { key: "AIUSESCH", name: "AI use index" },
        { key: "USE_AI", name: "% who use AI for schoolwork" },
        { key: "USE_AI_SUMMARISE", name: "% who use AI to summarise text" },
        { key: "USE_AI_RESEARCH", name: "% who use AI to research a topic" },
        { key: "USE_AI_DRAFT", name: "% who use AI to draft texts" },
        { key: "USE_AI_LEARN", name: "% who use AI to help them learn" },
      ],
    },
    {
      label: "Assess AI",
      measures: [
        { key: "ASSESS_AI_OUTPUT", name: "% assessed AI in class" },
      ],
    },
    {
      label: "Mean scores",
      measures: [
        { key: "SCIENCE_SCORES", name: "Science" },
        { key: "MATHEMATICS_SCORES", name: "Math" },
        { key: "READING_SCORES", name: "Reading" },
        { key: "COMPUTATIONAL_PROBLEM_SOLVING_SCORES", name: "Computational problem-solving" },
      ],
    },
  ];

type Props = {
  disabled?: readonly IndicatorKey[];
};

export default function IndicatorOptions({ disabled = [] }: Props) {
  return (
    <>
      {SECTIONS.map(section => (
        <optgroup key={section.label} label={section.label}>
          {section.measures.map(({ key, name }) => (
            <option key={key} value={key} disabled={disabled.includes(key)}>
              {name}
            </option>
          ))}
        </optgroup>
      ))}
    </>
  );
}
