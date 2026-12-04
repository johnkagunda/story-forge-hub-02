// Shim for expo-modules-core on web.
// expo-font's web build calls registerWebModule which is only available in
// newer versions of expo-modules-core. This stub makes it a no-op so
// expo-font can still initialize and load fonts normally on web.
// We do NOT re-export from 'expo-modules-core' here to avoid circular imports —
// Metro's resolveRequest intercepts 'expo-modules-core' and points here,
// so we resolve to the real file directly via the __real__ alias.

export * from '__expo_modules_core_real__';

export function registerWebModule(moduleImpl, _name) {
  try {
    if (typeof moduleImpl === 'function') {
      return moduleImpl();
    }
  } catch (e) {
    // ignore
  }
  return moduleImpl;
}
