/* Replace this adapter and the demo auth service with an authenticated backend.
   No credentials, network writes or real account data are used. */
const PawsStore = {
  read(key, fallback) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : JSON.parse(value);
    } catch {
      return fallback;
    }
  },
  write(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};
const demoAccounts = {
  donor: { id: 'demo-donor-alex', name: 'Alex', role: 'donor', label: 'Donor' },
  caregiver: { id: 'demo-caregiver-nino', name: 'Nino', role: 'caregiver', label: 'Caregiver' },
  coordinator: {
    id: 'demo-coordinator-mariam',
    name: 'Mariam',
    role: 'coordinator',
    label: 'Coordinator',
  },
};
const PawsAuth = {
  current() {
    const role = PawsStore.read('pog-session', null);
    return demoAccounts[role] || null;
  },
  signIn(role) {
    if (!demoAccounts[role]) return null;
    PawsStore.write('pog-session', role);
    return demoAccounts[role];
  },
  signOut() {
    PawsStore.remove('pog-session');
  },
  has(...roles) {
    return roles.includes(this.current()?.role);
  },
};
