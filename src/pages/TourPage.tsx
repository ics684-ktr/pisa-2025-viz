import type { ReactNode } from "react";
import { Link } from "react-router";
import { parseAsInteger, useQueryState } from "nuqs";
import WorldMap from "@/components/WorldMap";
import IndicatorScatter from "@/components/IndicatorScatter";
import OutcomesByAIUse from "@/components/OutcomesByAIUse";
import AIUseByBreakdown from "@/components/AIUseByBreakdown";

type Step = {
  url: string; // this step's own address, with any dropdowns it presets
  title: string;
  body: ReactNode;
  visual: ReactNode;
};

const STEPS: Step[] = [
  {
    url: "/tour?step=1",
    title: "The ubiquity of AI",
    body: (
      <>
        <p>
          AI is used everywhere, but not equally. On average across OECD countries, 86% of 15-year old students reported they use AI for school at least occasionally. That shouldn't surprise anyone, but it is an important reminder that schools need concern themselves with it.
        </p>
        <p>
          However, AI usage patterns differ across countries. This choropleth shows how much students use AI in each country. Values are centered around the OECD's average at 0, with red indicating more AI use than the OECD average, and blue less.
        </p>
        <p>
          The map reveals a striking pattern of omnipresent, yet unequal levels of AI use. Many students in areas such as South America and much of Central Asia are at least moderate AI users, while those in Ukraine, Japan, the surveyed regions in China, and the United States, generally use AI less.
        </p>
      </>
    ),
    visual: <WorldMap />,
  },
  {
    url: "/tour?step=2",
    title: "AI use and its relationship to student performance",
    body: (
      <>
        <p>
          The data reveals that AI use is slightly linked to lower performance in science. Plotting the same measure of AI use against mean science scores, we can see that there does appear to be a negative correlation across countries.
        </p>
        <p>
          However, massive outliers reveal that the effect is not certain. Some of the highest scorers in PISA 2025 sit at both ends of the AI use spectrum.

        </p>
        <p>
          For example, students in Singapore, which ranks 2nd for science scores, are some of the heaviest AI users. Singapore is the top-right-most dot on this plot. Contrarily, Japan is another top scorer in PISA 2025, yet they rank last in average AI usage. Japan is the left-most dot.
        </p>
      </>
    ),
    visual: <IndicatorScatter showToggles={true} />,
  },
  {
    url: "/tour?step=3&indicator=USE_AI_LEARN",
    title: "The importance of purposeful AI use",
    body: (
      <>
        <p>
          Students that never or almost never use AI generally perform better than those who do. However, AI users' performance appears to be related to both how much and for what purposes they use it.
        </p>
        <p>
          Interestingly, users that use AI <i>weekly</i> to <i>help them learn</i> (shown by the red line) score similarly in science to those that never use AI, though this advantage mostly disappears when adjusting scores for socio-economic background. When students use AI <i>daily</i> for any purpose, they generally score lower, with yearly doing the worst.
        </p>
        <p>
          Together, these patterns reflect the importance of purposeful and moderated usage of AI. Similar performance patterns may be found within many PISA systems, both OECD and non-OECD.
        </p>
      </>
    ),
    visual: <OutcomesByAIUse showToggles={false} />,
  },
  {
    url: "/tour?step=4&outcome=curiosity",
    title: "AI use is positively linked with intrinsic motivation",
    body: (
      <>
        <p>
          Academic performance is not the only outcome that matters. The OECD treats students' attitudes toward learning as outcomes in their own right, because they underpin students' readiness for the future and their capacity for lifelong learning.
        </p>
        <p>
          AI usage is positively linked to curiosity; the chart shows curiosity levels rise from occasional to daily use. This link appears in almost every PISA system, not just OECD ones, and a similar one appears for enjoying learning among students who use AI "to help me learn". Whether AI nurtures curiosity, or if it is the curious that reach for AI, is unclear.
        </p>
        <p>
          However, given that students' curiosity has declined in most systems since 2022 (<a href="https://doi.org/10.1787/73451bc5-en" target="_blank" rel="noreferrer">OECD, 2026</a>
          ), the widespread link may warrant further investigation into the relationship between AI use and students' attitudes toward learning.
        </p>
      </>
    ),
    visual: <OutcomesByAIUse showToggles={false} />,
  },
  {
    url: "/tour?step=5&country=KEN",
    title: "Some groups use AI less, and some are taught about it less",
    body: (
      <>
        <p>
          Access to AI as well as education about it is unequal. Some student characteristics, socio-economic background in particular, may heavily shape student access to AI and AI education.
        </p>
        <p>
          For example, socio-economically disadvantaged students in Kenya report <i>using AI</i> less on average than advantaged ones (78% vs 93%), while the gap is twice as large for having <i>assessed AI</i> in class (37% vs 69%). The OECD warns that, left unaddressed, such disparities could become "a new form of socio-economic divide in the age of AI."
        </p>
        <p>
          Socio-economic status is linked to access to digital resources such as devices, the internet and paid AI tools. Though it alone cannot fully explain performance differences among AI users, it may shed a light on an emerging AI divide.
        </p>
      </>
    ),
    visual: <AIUseByBreakdown showToggles={false} />,
  },
  {
    url: "/tour?step=6",
    title: "See the rest for yourself",
    body: (
      <>
        <p>
          The insights in this tour come mostly from the OECD's own findings. But data this important about the education of the next generation deserves a closer look than any one report can give it.
        </p>
        <p>
          This project aims to enable such exploration. Pick a country, compare student groups, or put any two measures side by side on the full map.
        </p>
      </>
    ),
    visual: (
      <Link className="tour__card" to="/map">
        <strong>Explore the data</strong>
        <span>AI use, scores, and student groups for each PISA 2025 participant.</span>
      </Link>
    ),
  },
];

export default function TourPage() {
  const [tourStep] = useQueryState("step", parseAsInteger.withDefault(1));
  const index = Math.min(Math.max(tourStep, 1), STEPS.length) - 1;
  const current = STEPS[index];
  const previous = STEPS[index - 1];
  const next = STEPS[index + 1];

  if (!current) {
    return null;
  }

  return (
    <div className="tour">
      <div className="tour__content">
        <article className="tour__text">
          <p className="tour__counter">
            {index + 1} of {STEPS.length}
          </p>
          <h2>{current.title}</h2>
          {current.body}
        </article>
        <nav className="tour__nav" aria-label="Tour navigation">
          {previous ? <Link to={previous.url}>Back</Link> : <span aria-disabled="true">Back</span>}
          {next ? <Link to={next.url}>Next</Link> : <span aria-disabled="true">Next</span>}
        </nav>
      </div>
      <div className="tour__chart">{current.visual}</div>
    </div>
  );
}
