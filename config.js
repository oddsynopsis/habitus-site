/*
  Habitus pitch site: tailoring and supplied details.
  Edit the defaults here, or override per prospect with URL parameters:
    ?company=Acme%20Logistics&segment=automotive&sites=4&pain=asn
  Values are validated in app.js before they are shown:
    company  letters, digits, spaces and basic punctuation, 60 characters at most
    segment  automotive | retail | general   (anything else falls back to the default)
    sites    whole number, 1 to 99
    pain     exceptions | asn | status | carrier | returns | billing
             (or the exact text of one of the six options)
*/
window.HABITUS_CONFIG = {
  // The four placeholders and their defaults (see the brief, "Placeholders for tailoring").
  company: 'your warehouse',
  segment: '3PL',
  sites: 3,
  pain: 'order and shipment exceptions',

  // Submissions are POSTed to formEndpoint. Keep the destination email out of this file.
  bookingUrl: '',        // e.g. 'https://cal.example/your-name/20min'  (all primary buttons use it once set)
  formEndpoint: 'https://balmy-moss-602.forms.space/untitled-form-rmc0ku'     // Optional https URL that accepts a JSON POST.
};
