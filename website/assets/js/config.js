/* Shedify website settings.
   CRM_URL is where quote requests are sent (Pete's CRM).
   The contact details below are what the website shows until the CRM's Settings page
   has its own, so Pete can change them there without a website update. */
window.SHEDIFY = {
  CRM_URL: 'https://crm.shedifykits.com',
  contact: {
    whatsapp: '14318872755',          // digits only with country code
    phone: '431-887-2755',
    email: 'jake@shedifykits.com',
    area: 'Winnipeg, Selkirk, Stonewall, Steinbach and the Interlake'
  },
  /* Ad tracking. Leave a line empty ('') and nothing is loaded for it. */
  TRACKING: {
    GOOGLE_TAG_ID: '',        // Google tag or Analytics ID, e.g. 'G-XXXXXXXXXX' or 'AW-123456789'
    GOOGLE_ADS_LEAD: '',      // Google Ads conversion for a quote request, e.g. 'AW-123456789/AbCdEfGhIj'
    GOOGLE_ADS_CONTACT: '',   // Google Ads conversion for a tap on the phone number (optional)
    META_PIXEL_ID: ''         // Facebook / Instagram Pixel ID, numbers only
  }
};
