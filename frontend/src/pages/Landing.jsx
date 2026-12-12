import { Link } from "react-router-dom";
import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ArrowRight,
  HardHat,
  LayoutDashboard,
  Users,
  Package,
  ClipboardList,
  ChartNoAxesCombined,
  Sparkles,
  CheckCircle2
} from "lucide-react";

import "../styles/landing.css";

const features = [
  {
    icon: Users,
    title: "Workforce",
    description: "Manage workers, attendance and daily labour costs."
  },
  {
    icon: Package,
    title: "Materials",
    description: "Track stock, material usage and inventory warnings."
  },
  {
    icon: ChartNoAxesCombined,
    title: "Project insights",
    description: "Understand expenses, milestones and site progress."
  },
  {
    icon: Sparkles,
    title: "Intelligent reports",
    description: "Generate weekly reports and draft construction estimates."
  }
];

function DashboardPreview() {
  return (
    <div className="preview-window">

      <aside className="preview-sidebar">

        <h3>nirmaan<span>.</span></h3>

        <div className="preview-nav active">
          <LayoutDashboard size={17} /> Overview
        </div>

        <div className="preview-nav">
          <Users size={17} /> Workforce
        </div>

        <div className="preview-nav">
          <Package size={17} /> Materials
        </div>

        <div className="preview-nav">
          <ClipboardList size={17} /> Daily logs
        </div>

      </aside>

      <div className="preview-main">

        <div className="preview-top">
          <div>
            <small>PROJECT OVERVIEW</small>
            <h2>Green Valley Apartments</h2>
          </div>

          <div className="preview-avatar">E</div>
        </div>

        <div className="preview-metrics">

          <div>
            <small>Project budget</small>
            <h3>₹50,00,000</h3>
          </div>

          <div>
            <small>Total expenses</small>
            <h3>₹35,800</h3>
          </div>

          <div>
            <small>Actual progress</small>
            <h3>25%</h3>
          </div>

        </div>

        <div className="preview-chart">

          <div className="chart-heading">
            <h3>Construction progress</h3>
            <span>Ahead of plan</span>
          </div>

          <div className="chart-bars">
            {[12, 24, 20, 38, 32, 54, 65, 85].map(
              (height, index) => (
                <motion.div
                  key={index}
                  initial={{ height: 0 }}
                  whileInView={{ height: `${height}%` }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.07 }}
                />
              )
            )}
          </div>

          <div className="chart-labels">
            <span>Week 1</span>
            <span>Week 2</span>
            <span>Week 3</span>
            <span>Week 4</span>
          </div>

        </div>

        <div className="preview-status">
          <CheckCircle2 size={18} />
          Your project is within budget.
        </div>

      </div>

    </div>
  );
}

export default function Landing() {

  const heroRef = useRef(null);
  const reducedMotion = useReducedMotion();

  function handleMouseMove(event) {

    if (reducedMotion) return;

    const rect = heroRef.current.getBoundingClientRect();

    heroRef.current.style.setProperty(
      "--mouse-x",
      `${event.clientX - rect.left}px`
    );

    heroRef.current.style.setProperty(
      "--mouse-y",
      `${event.clientY - rect.top}px`
    );
  }

  return (
    <div className="landing">

      {/* Floating navigation */}

      <nav className="landing-nav">

        <a href="#" className="brand">
          nirmaan<span>.</span>
        </a>

        <div className="nav-links">
          <a href="#product">Product</a>
          <a href="#features">Features</a>
          <a href="#workflow">How it works</a>
        </div>

        <Link to="/login" className="nav-cta">
          Sign in <ArrowUpRight size={16} />
        </Link>

      </nav>

      {/* Hero section */}

      <section
        className="hero"
        ref={heroRef}
        onPointerMove={handleMouseMove}
      >

        <motion.div
          className="hero-content"
          initial={{
            opacity: 0,
            y: reducedMotion ? 0 : 30
          }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >

          <div className="eyebrow">
            <HardHat size={16} />
            CONSTRUCTION, REIMAGINED.
          </div>

          <h1>
            Great buildings begin
            <br />
            with <span>better decisions.</span>
          </h1>

          <p>
            One intelligent workspace for your people,
            materials, finances and every milestone
            of your construction journey.
          </p>

          <Link to="/register" className="primary-cta">
            Get started
            <ArrowUpRight size={20} />
          </Link>

        </motion.div>

        {/* Product dashboard preview */}

        <motion.div
          id="product"
          className="product-preview"
          initial={{
            opacity: 0,
            y: reducedMotion ? 0 : 70,
            scale: reducedMotion ? 1 : 0.96
          }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1
          }}
          transition={{
            duration: 1,
            delay: 0.3
          }}
        >

          <DashboardPreview />

          <p className="preview-caption">
            Product preview · Illustrative project data
          </p>

        </motion.div>

      </section>

      {/* Features section */}

      <section
        id="features"
        className="features-section"
      >

        <div className="section-heading">

          <span>BUILT FOR THE REAL WORLD</span>

          <h2>
            Everything you need.
            <br />
            Nothing you don't.
          </h2>

          <p>
            Less paperwork. Fewer spreadsheets.
            More time to build.
          </p>

        </div>

        <div className="feature-grid">

          {features.map((feature, index) => {

            const Icon = feature.icon;

            return (
              <motion.article
                className="feature-card"
                key={feature.title}
                initial={{
                  opacity: 0,
                  y: reducedMotion ? 0 : 30
                }}
                whileInView={{
                  opacity: 1,
                  y: 0
                }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                whileHover={{
                  y: reducedMotion ? 0 : -6
                }}
              >

                <Icon size={30} strokeWidth={1.5} />

                <h3>{feature.title}</h3>

                <p>{feature.description}</p>

                <span className="feature-number">
                  0{index + 1}
                </span>

              </motion.article>
            );
          })}

        </div>

      </section>

      {/* User roles section */}

      <section
        id="workflow"
        className="workflow-section"
      >

        <div className="section-heading">

          <span>ONE CONNECTED WORKSPACE</span>

          <h2>
            Different roles.
            <br />
            One shared vision.
          </h2>

        </div>

        <div className="role-grid">

          {[
            [
              "01",
              "Engineer",
              "Plan, manage and make informed decisions."
            ],
            [
              "02",
              "Supervisor",
              "Record daily work and keep the site moving."
            ],
            [
              "03",
              "Owner",
              "Understand progress and stay informed."
            ]
          ].map(([number, role, description]) => (

            <motion.article
              className="role-card"
              key={role}
              initial={{ opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
            >

              <span>{number}</span>

              <h3>{role}</h3>

              <p>{description}</p>

              <ArrowRight size={24} />

            </motion.article>

          ))}

        </div>

      </section>

      {/* Footer */}

      <footer className="landing-footer">

        <p>Build better. Together.</p>

        <h2>nirmaan<span>.</span></h2>

        <div className="footer-bottom">

          <span>
            © {new Date().getFullYear()} Nirmaan
          </span>

          <a href="#">Back to top ↑</a>

        </div>

      </footer>

    </div>
  );
}