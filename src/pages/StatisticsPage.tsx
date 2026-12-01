import Plot from "react-plotly.js";
import { linearRegression, linearRegressionLine } from "simple-statistics";
import { Participants, AIUseIndex, ScienceScores } from "@/data";

const joinedData = Object.entries(ScienceScores)
    .map(([iso3, science_score]) => {
        const country = Participants[iso3];
        const aiusesch = AIUseIndex[iso3];
        if (!country ||
            !aiusesch ||
            aiusesch.value === null ||
            science_score.value === null
        ) return null;
        return { aiusesch, science_score, country };
    })
    .filter(d => d !== null);

const reg = linearRegression(joinedData.map(d => [d.aiusesch.value!, d.science_score.value!]));
const line = linearRegressionLine(reg);
const minX = Math.min(...joinedData.map(d => d.aiusesch.value!));
const maxX = Math.max(...joinedData.map(d => d.aiusesch.value!));

export default function StatisticsPage() {
    return (
        <div>
            <Plot
                data={[{
                    type: "scatter",
                    mode: "markers",
                    showlegend: false,
                    x: joinedData.map(d => d.aiusesch.value),
                    y: joinedData.map(d => d.science_score.value),
                    error_y: {
                        type: "data",
                        array: joinedData.map(d => d.science_score.se),
                        visible: true,
                    },
                    text: joinedData.map(d => d.country.name),
                    hovertemplate: "<b>%{text}</b><br>AI Use: %{x:.2f}<br>Science Score: %{y:.0f}<extra></extra>",
                    marker: { size: 8 },
                },
                {
                    type: "scatter",
                    mode: "lines+text",
                    showlegend: false,
                    x: [minX, maxX],
                    y: [line(minX), line(maxX)],
                    line: { color: "red", dash: "dash" },
                }]}

                layout={{
                    width: 600,
                    height: 600,
                    title: { text: "AI Use vs Science Score" },
                    xaxis: { title: { text: "AI Use Index" } },
                    yaxis: { title: { text: "Science Score" } },
                    annotations: [{
                        x: maxX,
                        y: line(maxX),
                        xref: "x",
                        yref: "y",
                        text: `y = ${reg.m.toFixed(2)}x + ${reg.b.toFixed(2)}`,
                        showarrow: false,
                        yshift: 0,
                        xshift: 15,
                    }]
                }}
            />
        </div>
    );
}