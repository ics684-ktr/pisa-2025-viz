export default function AboutPage() {
    return (
        <div className="about">
            <section className="about-hero">
                <h1>Meet the Team</h1>
                <p>
                    Aloha! We are graduate students enrolled in ISC 684 -
                    Advanced Data Visualization at the University of Hawaiʻi at Mānoa.
                    This project was created to help us understand the relationship between
                    AI usage and students in school. 
                </p>
            </section>
            <section>
                <h2>Team Members</h2>
                <ul className="team">
                    <li><strong>Rion</strong> - ICS Master's Student</li>
                    <li><strong>Truman</strong> - Ics Master's Student</li>
                    <li><strong>Kylie</strong> - Earth Sciences PhD Student</li>
                </ul>
            </section>
        </div>
    );
}