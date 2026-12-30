import React from 'react'
import { useNavigate } from 'react-router-dom'
import { useTheme } from '../context/ThemeContext'
import { ladakh } from '../assets/roadScenes'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { FilmGallery } from './FilmPlayer'
import VehicleIllustration from './VehicleIllustration'
import TagInvite from './TagInvite'
import {
  CarIcon,
  MotorbikeIcon,
  BicycleIcon,
  HelmetIcon,
  TruckIcon,
  BagIcon,
  LockIcon,
  BellIcon,
} from './icons'
import './LandingPage.css'

const STEPS = [
  {
    title: 'Choose your contacts',
    text: 'Add two or three people you trust. Verify your email and their contact details with one-time codes.',
  },
  {
    title: 'Print your sticker',
    text: 'Download the QR image and print it at home. Try scanning it with your phone before you stick it on.',
  },
  {
    title: 'Someone stops to help',
    text: 'A scan opens your emergency details. The person helping you can then send an alert and share their location.',
  },
]

const USE_CASES = [
  { icon: CarIcon, title: 'Car', text: 'A corner of the rear window, clear of the driver’s view.' },
  { icon: MotorbikeIcon, title: 'Motorbike', text: 'A flat spot on the tank or side panel.' },
  { icon: HelmetIcon, title: 'Helmet', text: 'On the back, away from vents and reflective strips.' },
  { icon: BicycleIcon, title: 'Bicycle', text: 'Along the top tube, where the code sits flat.' },
  { icon: TruckIcon, title: 'Truck', text: 'Inside the driver’s door, near the latch.' },
  { icon: BagIcon, title: 'Backpack', text: 'On a luggage tag attached to the handle.' },
]

const FEATURES = [
  {
    icon: LockIcon,
    title: 'What stays private',
    text: 'Your date of birth, sign-in email and emergency contacts’ phone numbers and emails stay off the public page.',
  },
  {
    icon: BellIcon,
    title: 'When an alert goes out',
    text: 'Opening the page doesn’t send anything. The person who taps “Notify contacts” can choose whether to include a map link.',
  },
]

const LandingPage = () => {
  const navigate = useNavigate()
  const { theme } = useTheme()

  const scrollTo = (id) => (e) => {
    e.preventDefault()
    document.getElementById(id)?.scrollIntoView()
  }

  return (
    <div className="landing-page">
      <header className="landing-header">
        <div className="lp-container header-inner">
          <Logo size="medium" />
          <nav className="header-links" aria-label="Primary">
            <a href="#how-it-works" onClick={scrollTo('how-it-works')}>How it works</a>
            <a href="#use-cases" onClick={scrollTo('use-cases')}>Sticker placement</a>
            <a href="#security" onClick={scrollTo('security')}>Privacy</a>
          </nav>
          <div className="header-actions">
            <ThemeToggle />
            <button className="action action--outline action--small" onClick={() => navigate('/login')}>Sign in</button>
          </div>
        </div>
      </header>

      <section className="hero">
        <div className="lp-container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">Emergency QR stickers</p>
            <h1 className="hero-title">
              Who should we alert if you’re hurt?
            </h1>
            <p className="hero-lead">
              Put a ScanSOS sticker on your car, bike or helmet. Someone who stops to help can scan it
              with their phone and email your emergency contacts, even if you can’t speak.
            </p>
            <div className="hero-actions">
              <button className="action" onClick={() => navigate('/register')}>Create profile</button>
              <a className="action action--link" href="#how-it-works" onClick={scrollTo('how-it-works')}>How it works</a>
            </div>
          </div>
          <div className="hero-visual">
            <VehicleIllustration />
          </div>
        </div>
      </section>

      <section id="how-it-works" className="lp-section">
        <div className="lp-container">
          <div className="section-head">
            <h2 className="section-title">How it works</h2>
          </div>
          <ol className="steps">
            {STEPS.map(({ title, text }, i) => (
              <li key={title} className="step">
                <span className="step-index" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="step-title">{title}</h3>
                <p className="step-text">{text}</p>
              </li>
            ))}
          </ol>
          <FilmGallery />
        </div>
      </section>

      <section id="use-cases" className="lp-section lp-section-alt">
        <div className="lp-container">
          <div className="section-head section-head-split">
            <h2 className="section-title">Where to put your sticker</h2>
            <p className="section-lead">
              You can print the same QR more than once. Update your profile and every copy still works.
            </p>
          </div>
          <div className="use-case-grid">
            {USE_CASES.map(({ icon: UseIcon, title, text }) => (
              <article key={title} className="use-case">
                <span className="use-case-icon"><UseIcon size={26} /></span>
                <div>
                  <h3 className="use-case-title">{title}</h3>
                  <p className="use-case-text">{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="security" className="lp-section">
        <div className="lp-container security-grid">
          <div className="security-intro">
            <h2 className="section-title">What can someone see?</h2>
            <p className="section-lead">
              Anyone with the link can see your name, photo, city, blood group and any medical notes you add.
              They need an internet connection, but no app or account.
            </p>
          </div>
          <div className="feature-list">
            {FEATURES.map(({ icon: FeatureIcon, title, text }) => (
              <div key={title} className="feature">
                <span className="feature-icon"><FeatureIcon size={20} /></span>
                <div>
                  <h3 className="feature-title">{title}</h3>
                  <p className="feature-text">{text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="lp-container">
        <TagInvite artwork={ladakh[theme]} />
      </div>

      <footer className="landing-footer">
        <div className="lp-container footer-grid">
          <div className="footer-brand">
            <Logo size="small" />
            <p>Emergency QR stickers for drivers and riders.</p>
          </div>
          <div className="footer-col">
            <h4>Product</h4>
            <a href="#how-it-works" onClick={scrollTo('how-it-works')}>How it works</a>
            <a href="#use-cases" onClick={scrollTo('use-cases')}>Sticker placement</a>
            <a href="#security" onClick={scrollTo('security')}>Privacy</a>
          </div>
          <div className="footer-col">
            <h4>Account</h4>
            <a href="#/register">Create profile</a>
            <a href="#/login">Sign in</a>
            <a href="#/forgot-password">Reset password</a>
          </div>
        </div>
        <div className="lp-container footer-bottom">
          <span>© {new Date().getFullYear()} ScanSOS. All rights reserved.</span>
          <span>ScanSOS does not call emergency services. In India, call 112.</span>
        </div>
      </footer>
    </div>
  )
}

export default LandingPage
