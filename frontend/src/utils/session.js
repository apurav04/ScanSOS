// The real sign-in is a secure cookie that page scripts can't read. These values only help the pages display things.

export const isSignedOut = (response) => response.status === 401 || response.status === 403

export const clearSignedInUser = () => {
  localStorage.removeItem('profileId')
  localStorage.removeItem('firstName')
  localStorage.removeItem('lastName')
}
