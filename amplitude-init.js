import * as amplitude from '@amplitude/unified';

// Amplitude ingestion key — public by design; move to an env var when you set up environments.
amplitude.initAll('efbd600e049c521c32cc93279185aebc', {"analytics":{"autocapture":true},"sessionReplay":{"sampleRate":1}});
amplitude.track('Viewed Snow Globe', { prompt_version: 'BA400.4' }); // helps improve this setup flow — safe to remove once you've verified the event lands
