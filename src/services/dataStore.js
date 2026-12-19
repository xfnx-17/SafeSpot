let servicePromise;
// A failed chunk load is not cached, so "Cuba lagi" can fetch it again.
const service = () =>
  (servicePromise ??= import('./locationService').catch((error) => {
    servicePromise = undefined;
    throw error;
  }));
const call = (method) => async (...args) => (await service())[method](...args);

// Load Firebase-backed persistence after the app shell has painted.
export const DataStore = Object.freeze({
  locations: Object.freeze({
    subscribe(onUpdate, onModeChange, options) {
      let cancelled = false;
      let unsubscribe;
      service()
        .then((api) => { if (!cancelled) unsubscribe = api.subscribeLocations(onUpdate, onModeChange, options); })
        .catch(() => {
          if (cancelled) return;
          onModeChange?.('unavailable');
          onUpdate([]);
        });
      return () => { cancelled = true; unsubscribe?.(); };
    },
    create: call('createLocation'),
    update: call('updateLocation'),
    remove: call('deleteLocationById'),
    seed: call('seedInitialLocationsToStore')
  }),
  reports: Object.freeze({
    subscribe(onUpdate) {
      let cancelled = false;
      let unsubscribe;
      service()
        .then((api) => { if (!cancelled) unsubscribe = api.subscribeConditionReports(onUpdate); })
        .catch(() => { if (!cancelled) onUpdate([]); });
      return () => { cancelled = true; unsubscribe?.(); };
    },
    submit: call('submitConditionReport'),
    review: call('reviewConditionReport')
  }),
  photos: Object.freeze({
    upload: call('uploadLocationPhoto')
  })
});
