const About = () => {
  return (
    <div>
      <div className="page">
        <div className="eyebrow"><span className="eyebrow-line" /> ABOUT THE WORKSPACE</div>
        <h1>About Northstar</h1>
        <p className="page-subtitle">A simple workspace for managing customers and their bank accounts.</p>
        <section className="panel about-card">
          <h2>Customer-first account management</h2>
          <p>Use this workspace to keep customer profiles current and manage the accounts connected to them. Customer and account changes are saved through the Spring Boot API.</p>
        </section>
      </div>
    </div>
  )
}

export default About
