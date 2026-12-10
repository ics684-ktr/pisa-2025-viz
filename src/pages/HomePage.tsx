import { Link } from "react-router";

const MATERIALS = [
  {
    label: "Student Questionnaire (PDF)",
    description: "The full computer-based questionnaire students answered in PISA 2025.",
    url: "https://www.oecd.org/content/dam/oecd/en/data/datasets/pisa/pisa-2025-datasets/questionnaires/STUDENT%20QUESTIONNAIRE%20PISA%202025.pdf",
  },
  {
    label: "ICT Familiarity Questionnaire (PDF)",
    description: "Optional questionnaire on students' use of digital technology.",
    url: "https://www.oecd.org/content/dam/oecd/en/data/datasets/pisa/pisa-2025-datasets/questionnaires/ICT%20QUESTIONNAIRE%20PISA%202025.pdf",
  },
  {
    label: "School Questionnaire (PDF)",
    description: "Answered by school principals.",
    url: "https://www.oecd.org/content/dam/oecd/en/data/datasets/pisa/pisa-2025-datasets/questionnaires/SCHOOL%20QUESTIONNAIRE%20PISA%202025.pdf",
  },
  {
    label: "Try the PISA test",
    description: "Interactive sample questions, including PISA 2025 science units.",
    url: "https://www.oecd.org/en/about/programmes/pisa/pisa-test.html",
  },
  {
    label: "Released PISA 2025 science items",
    description: "Example test questions with explanations, from PISA 2025 Results (Volume I).",
    url: "https://www.oecd.org/en/publications/pisa-2025-results-volume-i_73451bc5-en/full-report/released-items-from-the-pisa-2025-science-and-learning-in-the-digital-world-ldw-assessments_b90631fa.html",
  },
];

export default function HomePage() {
    return (
        <div className="home">
            <section className="home-hero">
                <h1>What is the relationship between AI usage and student outcomes?</h1>
            </section>
            <div className="home-text">
            <h2>Understanding the Data</h2>
            <p>
                This website pulls data from the OECD's 2025 PISA study.
                The OECD Programme for International Student Assessment (PISA) is a collaborative effort among OECD
                Member countries and non-Member partner countries and economies to measure how well 15-year-old
                students approaching the end of compulsory schooling are prepared to meet the challenges of today’s
                knowledge societies. The assessment is forward-looking: rather than focusing on the extent to which
                students have mastered a specific school curriculum, it looks at their ability to use their knowledge and
                skills to meet real-life challenges. PISA surveys have been conducted every three to four years since 2000. PISA 2025 is the ninth survey,
                and the following is scheduled for 2029. 2025 is the first round to ask students about artificial intelligence.
            </p>
            <h3>Test Material</h3>
                <p>
                    The PISA 2025 assessment focused on science, along with reading, mathematics and 
                    computational problem-solving. In each round of PISA, one subject is tested 
                    in detail among the core subjects of science, reading and mathematics. 
                    The main subject in 2025 was science, as it was in 2006 and 2015. 2025 
                    is the first round to ask students about AI. Test items were a mixture of 
                    multiple-choice questions and questions requiring students to construct their own responses. 
                    The items were organised in groups based on a passage setting out a real-life situation. 
                </p>
                <ul>
                    {MATERIALS.map((m) => (
                        <li key={m.url}>
                            <a href={m.url} target="_blank" rel="noopener noreferrer">
                                {m.label}
                            </a>
                            <span> - {m.description}</span>
                        </li>
                    ))}
                </ul>
            <h2>Navigating the Site</h2>
            <p>
                Use the navigation bar at the top of the page to explore the data. The <Link to="/tour">Tour</Link> page
                gives you a guided tour showing the OECD's main interpretations of the AI data shown with the same
                charts you'll find on the map. The <Link to="/map">Map</Link> page shows a 
                world map of AI usage in schools around the world and allows you to explore the data and discover
                trends in student performance. Click on a country in it to see more details about that country.
            </p>
            </div>
        </div>
    );
}