import React, { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ProfileHeader from './ProfileHeader'
import ContactOtp from './ContactOtp'
import PhotoCropModal from './PhotoCropModal'
import './RegistrationForm.css'

const RegistrationForm = () => {
  const navigate = useNavigate()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    email: '',
    password: '',
    confirmPassword: '',
    photo: null,
    bloodGroup: '',
    medicalNotes: '',
    cityArea: '',
    securityQuestion: '',
    securityAnswer: '',
    emergencyContacts: [
      { phone: '', email: '' },
      { phone: '', email: '' },
      { phone: '', email: '' }
    ]
  })

  const [errors, setErrors] = useState({})
  const [photoPreview, setPhotoPreview] = useState(null)
  const [rawPhotoFile, setRawPhotoFile] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  // Keyed by `${index}-${field}`; holds the exact value that passed OTP verification.
  const [verifiedValues, setVerifiedValues] = useState({})

  const isContactFieldVerified = (index, field) => {
    const value = formData.emergencyContacts[index][field].trim()
    return value !== '' && verifiedValues[`${index}-${field}`] === value
  }

  const markVerified = (index, field, value) => {
    setVerifiedValues(prev => ({ ...prev, [`${index}-${field}`]: value }))
  }

  const isCompleteContact = (contact) =>
    contact.phone.trim() && contact.email.trim() &&
    validatePhone(contact.phone.trim()) && validateEmail(contact.email.trim())

  const getUnverifiedContactNumbers = () =>
    formData.emergencyContacts
      .map((contact, index) => ({ contact, index }))
      .filter(({ contact, index }) =>
        isCompleteContact(contact) &&
        !(isContactFieldVerified(index, 'phone') && isContactFieldVerified(index, 'email')))
      .map(({ index }) => index + 1)

  const handleInputChange = (e) => {
    const { name, value } = e.target
    setFormData(prev => ({
      ...prev,
      [name]: value
    }))
    // Clear error when user starts typing
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }))
    }
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setErrors(prev => ({ ...prev, photo: 'Please select an image file' }))
      e.target.value = ''
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrors(prev => ({ ...prev, photo: 'Image size must be less than 5MB' }))
      e.target.value = ''
      return
    }

    setErrors(prev => ({ ...prev, photo: '' }))
    setRawPhotoFile(file)
    e.target.value = ''
  }

  const handleContactChange = (index, field, value) => {
    const contacts = [...formData.emergencyContacts]
    contacts[index] = {
      ...contacts[index],
      [field]: value
    }
    setFormData(prev => ({
      ...prev,
      emergencyContacts: contacts
    }))
    // Clear errors for this field
    if (errors[`contact-${index}-${field}`]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[`contact-${index}-${field}`]
        return newErrors
      })
    }
    // Clear duplicate errors
    if (errors[`contact-${index}-duplicate`]) {
      setErrors(prev => {
        const newErrors = { ...prev }
        delete newErrors[`contact-${index}-duplicate`]
        return newErrors
      })
    }
  }

  const validatePhone = (phone) => {
    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/
    return phoneRegex.test(phone.replace(/\s/g, ''))
  }

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    return emailRegex.test(email)
  }

  // Real-time validation to update button state
  useEffect(() => {
    // Clear validation errors on form data change, but keep required field checks
    const newErrors = {}
    
    // Only show format errors, not missing field errors (those are shown in missing fields message)
    formData.emergencyContacts.forEach((contact, index) => {
      const phone = contact.phone.trim()
      const email = contact.email.trim()
      
      if (phone && !validatePhone(phone)) {
        newErrors[`contact-${index}-phone`] = 'Invalid phone number format'
      }
      if (email && !validateEmail(email)) {
        newErrors[`contact-${index}-email`] = 'Invalid email format'
      }
    })
    
    // Check for duplicates
    const validContacts = formData.emergencyContacts
      .map((contact, idx) => ({
        phone: contact.phone.trim(),
        email: contact.email.trim(),
        index: idx
      }))
      .filter(c => c.phone && c.email && validatePhone(c.phone) && validateEmail(c.email))
    
    for (let i = 0; i < validContacts.length; i++) {
      for (let j = i + 1; j < validContacts.length; j++) {
        const contact1 = validContacts[i]
        const contact2 = validContacts[j]
        if (contact1.phone === contact2.phone || contact1.email === contact2.email) {
          newErrors[`contact-${contact1.index}-duplicate`] = 'This contact is a duplicate'
          newErrors[`contact-${contact2.index}-duplicate`] = 'This contact is a duplicate'
        }
      }
    }
    
    setErrors(newErrors)
  }, [formData])

  const [verifiedAccountEmail, setVerifiedAccountEmail] = useState('')
  const isAccountEmailVerified = !!formData.email.trim() &&
    verifiedAccountEmail.toLowerCase() === formData.email.trim().toLowerCase()

  const getMissingRequiredFields = () => {
    const missing = []
    
    if (!formData.firstName.trim()) missing.push('First Name')
    if (!formData.lastName.trim()) missing.push('Last Name')
    if (!formData.photo) missing.push('Profile Photo')
    if (!formData.bloodGroup) missing.push('Blood Group')
    if (!formData.cityArea.trim()) missing.push('City/Area')
    if (!formData.dateOfBirth.trim()) missing.push('Date of Birth')
    if (!formData.email.trim() || !validateEmail(formData.email.trim())) {
      missing.push('Account Email')
    } else if (!isAccountEmailVerified) {
      missing.push('Verify your account email with OTP')
    }
    
    // Check for at least 2 valid contacts
    const validContacts = formData.emergencyContacts.filter(contact => {
      const hasValidPhone = contact.phone.trim() && validatePhone(contact.phone)
      const hasValidEmail = contact.email.trim() && validateEmail(contact.email)
      return hasValidPhone && hasValidEmail
    })
    
    if (validContacts.length < 2) {
      missing.push('Emergency Contacts (at least 2 required)')
    }

    getUnverifiedContactNumbers().forEach(n => {
      missing.push(`Verify phone and email for Contact ${n}`)
    })
    
    return missing
  }

  const isFormValid = () => {
    return getMissingRequiredFields().length === 0 && !hasValidationErrors()
  }

  const hasValidationErrors = () => {
    // Check for validation errors (format errors, duplicates, etc.)
    return Object.keys(errors).length > 0
  }

  const sectionStatus = {
    personal: !!(formData.firstName.trim() && formData.lastName.trim() && formData.dateOfBirth && formData.photo && formData.cityArea.trim()),
    medical: !!formData.bloodGroup,
    account: validateEmail(formData.email.trim()) &&
      isAccountEmailVerified &&
      formData.password.length >= 6 &&
      formData.password === formData.confirmPassword &&
      !!formData.securityQuestion &&
      !!formData.securityAnswer.trim(),
    contacts: formData.emergencyContacts.filter(isCompleteContact).length >= 2 && getUnverifiedContactNumbers().length === 0,
  }

  const validateForm = () => {
    const newErrors = {}

    // Required fields
    if (!formData.firstName.trim()) {
      newErrors.firstName = 'First name is required'
    }
    if (!formData.lastName.trim()) {
      newErrors.lastName = 'Last name is required'
    }
    if (!formData.dateOfBirth.trim()) {
      newErrors.dateOfBirth = 'Date of birth is required'
    } else {
      const dob = new Date(formData.dateOfBirth)
      if (isNaN(dob.getTime()) || dob > new Date()) {
        newErrors.dateOfBirth = 'Please enter a valid date of birth'
      }
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Email is required'
    } else if (!validateEmail(formData.email)) {
      newErrors.email = 'Invalid email format'
    } else if (!isAccountEmailVerified) {
      newErrors.email = 'Please verify your email address with the OTP code'
    }
    if (!formData.password.trim()) {
      newErrors.password = 'Password is required'
    } else if (formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters'
    }
    if (!formData.confirmPassword.trim()) {
      newErrors.confirmPassword = 'Please confirm your password'
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match'
    }
    if (!formData.photo) {
      newErrors.photo = 'Photo is required'
    }
    if (!formData.bloodGroup) {
      newErrors.bloodGroup = 'Blood group is required'
    }
    if (!formData.cityArea.trim()) {
      newErrors.cityArea = 'City/Area is required'
    }
    if (!formData.securityQuestion) {
      newErrors.securityQuestion = 'Security question is required'
    }
    if (!formData.securityAnswer.trim()) {
      newErrors.securityAnswer = 'Security answer is required'
    }

    // Validate emergency contacts
    const validContacts = []
    formData.emergencyContacts.forEach((contact, index) => {
      const phone = contact.phone.trim()
      const email = contact.email.trim()
      
      // Check if contact has both phone and email
      if (phone || email) {
        if (!phone) {
          newErrors[`contact-${index}-phone`] = 'Phone is required for this contact'
        } else if (!validatePhone(phone)) {
          newErrors[`contact-${index}-phone`] = 'Invalid phone number format'
        }
        
        if (!email) {
          newErrors[`contact-${index}-email`] = 'Email is required for this contact'
        } else if (!validateEmail(email)) {
          newErrors[`contact-${index}-email`] = 'Invalid email format'
        }
        
        // If both are valid, add to valid contacts
        if (phone && email && validatePhone(phone) && validateEmail(email)) {
          validContacts.push({ phone, email, index })
        }
      }
    })

    // Check for at least 2 valid contacts
    if (validContacts.length < 2) {
      newErrors.emergencyContacts = 'At least 2 complete emergency contacts are required'
    } else if (getUnverifiedContactNumbers().length > 0) {
      newErrors.emergencyContacts = 'Verify the phone and email of every emergency contact before continuing'
    }

    // Check for duplicate contacts
    for (let i = 0; i < validContacts.length; i++) {
      for (let j = i + 1; j < validContacts.length; j++) {
        const contact1 = validContacts[i]
        const contact2 = validContacts[j]
        
        if (contact1.phone === contact2.phone || contact1.email === contact2.email) {
          newErrors[`contact-${contact1.index}-duplicate`] = 'This contact is a duplicate'
          newErrors[`contact-${contact2.index}-duplicate`] = 'This contact is a duplicate'
        }
      }
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    if (!validateForm()) {
      return
    }

    setIsSubmitting(true)

    try {
      const submitData = new FormData()
      submitData.append('firstName', formData.firstName)
      submitData.append('lastName', formData.lastName)
      submitData.append('dateOfBirth', formData.dateOfBirth)
      submitData.append('email', formData.email)
      submitData.append('password', formData.password)
      submitData.append('photo', formData.photo)
      submitData.append('cityArea', formData.cityArea)
      submitData.append('bloodGroup', formData.bloodGroup)
      submitData.append('securityQuestion', formData.securityQuestion)
      submitData.append('securityAnswer', formData.securityAnswer)
      if (formData.medicalNotes) {
        submitData.append('medicalNotes', formData.medicalNotes)
      }
      
      // Add valid emergency contacts
      formData.emergencyContacts.forEach((contact) => {
        const phone = contact.phone.trim()
        const email = contact.email.trim()
        if (phone && email && validatePhone(phone) && validateEmail(email)) {
          submitData.append('emergencyPhones', phone)
          submitData.append('emergencyEmails', email)
        }
      })

      // TODO: Replace with actual API endpoint
      const response = await fetch('/api/profiles', {
        method: 'POST',
        body: submitData
      })

      if (response.ok) {
        const result = await response.json()
        localStorage.setItem('profileId', result.profileId)
        if (result.firstName) localStorage.setItem('firstName', result.firstName)
        if (result.lastName) localStorage.setItem('lastName', result.lastName)
        navigate('/payment')
      } else {
        const errorData = await response.json().catch(() => ({}))
        const message = response.status === 409
          ? (errorData.message || 'Email already registered')
          : (errorData.message || 'Failed to create profile')
        setErrors(prev => ({ ...prev, submit: message }))
      }
    } catch (error) {
      console.error('Error submitting form:', error)
      alert('An error occurred. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const steps = [
    { id: 'reg-personal', title: 'Personal details', text: 'Name, date of birth, photo and city', done: sectionStatus.personal },
    { id: 'reg-medical', title: 'Medical information', text: 'Blood group and notes for responders', done: sectionStatus.medical },
    { id: 'reg-account', title: 'Account and recovery', text: 'Sign-in email, password, security question', done: sectionStatus.account },
    { id: 'reg-contacts', title: 'Emergency contacts', text: 'At least 2, each verified by code', done: sectionStatus.contacts },
  ]

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ block: 'start' })
  }

  return (
    <div className="reg-page">
      <ProfileHeader hint="Already registered?">
        <button type="button" className="action action--outline action--small" onClick={() => navigate('/login')}>Sign in</button>
      </ProfileHeader>

      {rawPhotoFile && (
        <PhotoCropModal
          file={rawPhotoFile}
          onCancel={() => setRawPhotoFile(null)}
          onConfirm={(croppedFile, previewUrl) => {
            setFormData(prev => ({ ...prev, photo: croppedFile }))
            setPhotoPreview(previewUrl)
            setRawPhotoFile(null)
            setErrors(prev => ({ ...prev, photo: '' }))
          }}
        />
      )}

      <div className="reg-layout">
        <aside className="reg-aside">
          <h1 className="reg-title">Create your emergency ID</h1>
          <p className="reg-lead">
            Have your photo and the phone numbers and emails of two emergency contacts ready.
          </p>
          <ol className="reg-steps">
            {steps.map((step, i) => (
              <li key={step.id}>
                <button type="button" className={`reg-step ${step.done ? 'is-done' : ''}`} onClick={() => scrollToSection(step.id)}>
                  <span className="reg-step-marker">
                    {step.done ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
                    ) : (
                      String(i + 1).padStart(2, '0')
                    )}
                  </span>
                  <span className="reg-step-copy">
                    <span className="reg-step-title">{step.title}</span>
                    <span className="reg-step-text">{step.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
          <div className="reg-aside-note">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="1.5" /><path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            Your contacts’ numbers and email addresses won’t appear on the QR page.
          </div>
        </aside>

        <main className="reg-card">
        <form onSubmit={handleSubmit} className="registration-form">
          {errors.submit && (
            <div className="error-banner">
              {errors.submit}
            </div>
          )}
          <section id="reg-personal" className="form-section">
            <div className="reg-section-head">
              <span className="reg-section-num">01</span>
              <div>
                <h2 className="section-title">Personal details</h2>
                <p className="section-description">Your name, photo and city will be public. Your date of birth stays private.</p>
              </div>
            </div>
            
            <div className="form-row">
              <div className="form-group">
                <label htmlFor="firstName">First name <span className="required">*</span></label>
                <input
                  type="text"
                  id="firstName"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  className={errors.firstName ? 'error' : ''}
                  placeholder="Enter your first name"
                />
                {errors.firstName && <span className="error-message">{errors.firstName}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="lastName">Last name <span className="required">*</span></label>
                <input
                  type="text"
                  id="lastName"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  className={errors.lastName ? 'error' : ''}
                  placeholder="Enter your last name"
                />
                {errors.lastName && <span className="error-message">{errors.lastName}</span>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="dateOfBirth">Date of birth <span className="required">*</span></label>
              <input
                type="date"
                id="dateOfBirth"
                name="dateOfBirth"
                value={formData.dateOfBirth}
                onChange={handleInputChange}
                className={errors.dateOfBirth ? 'error' : ''}
                max={new Date().toISOString().split('T')[0]}
              />
              {errors.dateOfBirth && <span className="error-message">{errors.dateOfBirth}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="photo">Profile photo <span className="required">*</span></label>
              <div className="photo-upload-container">
                {photoPreview ? (
                  <div className="photo-id-preview">
                    <div className="photo-id-avatar-ring">
                      <img src={photoPreview} alt="Emergency ID preview" className="photo-id-avatar" />
                    </div>
                    <div className="photo-id-meta">
                      <span className="photo-id-label">Emergency ID preview</span>
                      <strong className="photo-id-name">
                        {[formData.firstName, formData.lastName].filter(Boolean).join(' ') || 'Your Name'}
                      </strong>
                    </div>
                    <div className="photo-id-actions">
                      <button
                        type="button"
                        onClick={() => document.getElementById('photo')?.click()}
                        className="action action--outline action--small"
                      >
                        Change photo
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoPreview(null)
                          setFormData(prev => ({ ...prev, photo: null }))
                        }}
                        className="action action--link action--small"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="photo-upload-placeholder">
                    <button type="button" className="action action--outline action--small"
                      onClick={() => document.getElementById('photo').click()}>
                      Choose photo
                    </button>
                    <span className="photo-hint">Use a clear photo of your face, up to 5 MB. You can crop it next.</span>
                  </div>
                )}
                <input
                  type="file"
                  id="photo"
                  name="photo"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  style={{ display: 'none' }}
                />
              </div>
              {errors.photo && <span className="error-message">{errors.photo}</span>}
            </div>

            <div className="form-group form-group-full">
              <label htmlFor="cityArea">City or area <span className="required">*</span></label>
              <input
                type="text"
                id="cityArea"
                name="cityArea"
                value={formData.cityArea}
                onChange={handleInputChange}
                className={errors.cityArea ? 'error' : ''}
                placeholder="e.g. Mumbai"
              />
              {errors.cityArea && <span className="error-message">{errors.cityArea}</span>}
            </div>
          </section>

          <section id="reg-medical" className="form-section">
            <div className="reg-section-head">
              <span className="reg-section-num">02</span>
              <div>
                <h2 className="section-title">Medical information</h2>
                <p className="section-description">Anyone who scans your QR can read what you add here.</p>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="bloodGroup">Blood group <span className="required">*</span></label>
              <select
                id="bloodGroup"
                name="bloodGroup"
                value={formData.bloodGroup}
                onChange={handleInputChange}
                className={errors.bloodGroup ? 'error' : ''}
              >
                <option value="">Select blood group</option>
                <option value="A+">A+</option>
                <option value="A-">A-</option>
                <option value="B+">B+</option>
                <option value="B-">B-</option>
                <option value="AB+">AB+</option>
                <option value="AB-">AB-</option>
                <option value="O+">O+</option>
                <option value="O-">O-</option>
              </select>
              {errors.bloodGroup && <span className="error-message">{errors.bloodGroup}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="medicalNotes">Medical notes and allergies</label>
              <textarea
                id="medicalNotes"
                name="medicalNotes"
                value={formData.medicalNotes}
                onChange={handleInputChange}
                rows="3"
                placeholder="Any medical conditions, allergies, or important notes..."
              />
            </div>
          </section>

          <section id="reg-account" className="form-section">
            <div className="reg-section-head">
              <span className="reg-section-num">03</span>
              <div>
                <h2 className="section-title">Account and recovery</h2>
                <p className="section-description">We’ll send a code to this email to verify it.</p>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="email">Email address <span className="required">*</span></label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={errors.email ? 'error' : ''}
                placeholder="your.email@example.com"
              />
              {errors.email && <span className="error-message">{errors.email}</span>}
              <ContactOtp
                channel="email"
                purpose="account"
                value={formData.email.trim()}
                canSend={validateEmail(formData.email.trim())}
                verified={isAccountEmailVerified}
                onVerified={(val) => {
                  setVerifiedAccountEmail(val)
                  setErrors(prev => {
                    if (!prev.email) return prev
                    const next = { ...prev }
                    delete next.email
                    return next
                  })
                }}
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="password">Password <span className="required">*</span></label>
                <input
                  type="password"
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className={errors.password ? 'error' : ''}
                  placeholder="Minimum 6 characters"
                />
                {errors.password && <span className="error-message">{errors.password}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="confirmPassword">Confirm password <span className="required">*</span></label>
                <input
                  type="password"
                  id="confirmPassword"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleInputChange}
                  className={errors.confirmPassword ? 'error' : ''}
                  placeholder="Re-enter your password"
                />
                {errors.confirmPassword && <span className="error-message">{errors.confirmPassword}</span>}
              </div>
            </div>

            <div className="form-row">
            <div className="form-group">
              <label htmlFor="securityQuestion">Security question <span className="required">*</span></label>
              <select
                id="securityQuestion"
                name="securityQuestion"
                value={formData.securityQuestion}
                onChange={handleInputChange}
                className={errors.securityQuestion ? 'error' : ''}
              >
                <option value="">Select a security question</option>
                <option value="What was the name of your first pet?">What was the name of your first pet?</option>
                <option value="What city were you born in?">What city were you born in?</option>
                <option value="What was your mother's maiden name?">What was your mother's maiden name?</option>
                <option value="What was the name of your elementary school?">What was the name of your elementary school?</option>
                <option value="What was your childhood nickname?">What was your childhood nickname?</option>
                <option value="What is your favorite movie?">What is your favorite movie?</option>
              </select>
              {errors.securityQuestion && <span className="error-message">{errors.securityQuestion}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="securityAnswer">Your answer <span className="required">*</span></label>
              <input
                type="text"
                id="securityAnswer"
                name="securityAnswer"
                value={formData.securityAnswer}
                onChange={handleInputChange}
                className={errors.securityAnswer ? 'error' : ''}
                placeholder="Enter your answer"
              />
              {errors.securityAnswer && <span className="error-message">{errors.securityAnswer}</span>}
            </div>
            </div>
          </section>

          <section id="reg-contacts" className="form-section">
            <div className="reg-section-head">
              <span className="reg-section-num">04</span>
              <div>
                <h2 className="section-title">Emergency contacts</h2>
                <p className="section-description">Choose two or three people to receive alerts by email. Verify each phone number and email with a code.</p>
              </div>
            </div>

            {formData.emergencyContacts.map((contact, index) => (
              <div key={index} className="contact-card">
                <div className="contact-header">
                  <h3 className="contact-number">Contact {index + 1} {index < 2 && <span className="required">*</span>}</h3>
                </div>
                <div className="contact-fields">
                  <div className="form-group">
                    <label htmlFor={`contact-${index}-phone`}>Phone number {index < 2 && <span className="required">*</span>}</label>
                    <input
                      type="tel"
                      id={`contact-${index}-phone`}
                      value={contact.phone}
                      onChange={(e) => handleContactChange(index, 'phone', e.target.value)}
                      className={errors[`contact-${index}-phone`] || errors[`contact-${index}-duplicate`] ? 'error' : ''}
                      placeholder="+1 (555) 123-4567"
                    />
                    {errors[`contact-${index}-phone`] && (
                      <span className="error-message">{errors[`contact-${index}-phone`]}</span>
                    )}
                    {errors[`contact-${index}-duplicate`] && !errors[`contact-${index}-phone`] && (
                      <span className="error-message">{errors[`contact-${index}-duplicate`]}</span>
                    )}
                    <ContactOtp
                      channel="phone"
                      value={contact.phone.trim()}
                      canSend={!!contact.phone.trim() && validatePhone(contact.phone.trim()) && !errors[`contact-${index}-duplicate`]}
                      verified={isContactFieldVerified(index, 'phone')}
                      onVerified={(value) => markVerified(index, 'phone', value)}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor={`contact-${index}-email`}>Email address {index < 2 && <span className="required">*</span>}</label>
                    <input
                      type="email"
                      id={`contact-${index}-email`}
                      value={contact.email}
                      onChange={(e) => handleContactChange(index, 'email', e.target.value)}
                      className={errors[`contact-${index}-email`] || errors[`contact-${index}-duplicate`] ? 'error' : ''}
                      placeholder="contact@example.com"
                    />
                    {errors[`contact-${index}-email`] && (
                      <span className="error-message">{errors[`contact-${index}-email`]}</span>
                    )}
                    {errors[`contact-${index}-duplicate`] && !errors[`contact-${index}-email`] && (
                      <span className="error-message">{errors[`contact-${index}-duplicate`]}</span>
                    )}
                    <ContactOtp
                      channel="email"
                      value={contact.email.trim()}
                      canSend={!!contact.email.trim() && validateEmail(contact.email.trim()) && !errors[`contact-${index}-duplicate`]}
                      verified={isContactFieldVerified(index, 'email')}
                      onVerified={(value) => markVerified(index, 'email', value)}
                    />
                  </div>
                </div>
              </div>
            ))}
            {errors.emergencyContacts && (
              <span className="error-message">{errors.emergencyContacts}</span>
            )}
          </section>

          <div className="form-actions">
            <p className="section-description">Your profile is free. You can unlock the printable QR later with a ₹99 test payment.</p>
            <button
              type="submit"
              className="action submit-btn"
              disabled={isSubmitting || !isFormValid()}
            >
              {isSubmitting ? 'Creating profile…' : 'Create profile'}
            </button>
            {getMissingRequiredFields().length > 0 && (
              <div className="missing-fields-message">
                <p className="missing-fields-title">Still needed</p>
                <ul className="missing-fields-list">
                  {getMissingRequiredFields().map((field, index) => (
                    <li key={index}>{field}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </form>
        </main>
      </div>
    </div>
  )
}

export default RegistrationForm

