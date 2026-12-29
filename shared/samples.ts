import type { ScanInput } from './engine';

/** Fictitious demo scenarios. ".example" domains are reserved and cannot be real websites. */
export interface Sample { id: string; page: string; en: string; hi: string; input: ScanInput }
export const SAMPLES: Sample[] = [
  { id: 'fee', page: 'checker', en: 'Internship asking a registration fee', hi: 'पंजीकरण शुल्क माँगती इंटर्नशिप',
    input: { company: 'BrightPath Labs', text: 'Dear Candidate, Congratulations!!! You have been selected for the Data Science Internship without any interview. Stipend ₹25,000 per month. Pay a refundable registration fee of ₹1,499 via UPI within 2 hours or your seat will be cancelled. Send your Aadhaar and bank details to confirm.' } },
  { id: 'gmail', page: 'company', en: 'HR writing from a free email', hi: 'मुफ़्त ईमेल से लिखता HR',
    input: { company: 'Northwind Technologies', website: 'https://northwind-tech.example', email: 'northwind.hr.demo@gmail.com', text: 'Kindly do the needful and reply immediately with your documents. Contact our HR on WhatsApp only.' } },
  { id: 'look', page: 'scanner', en: 'Lookalike company website', hi: 'नकली मिलती-जुलती वेबसाइट',
    input: { website: 'https://northwind-tech.example', link: 'http://northwlnd-tech-careers.example/apply-now' } },
  { id: 'wa', page: 'screenshot', en: 'WhatsApp job message', hi: 'व्हाट्सऐप नौकरी संदेश',
    input: { text: 'Hello! Part time work from home. Like videos and earn ₹3,000 per day. Only 10 slots left, join on Telegram today only. A small security deposit of Rs 500 is required, send by QR code.' } },
  { id: 'pdf', page: 'pdf', en: 'Suspicious offer letter PDF', hi: 'संदिग्ध ऑफ़र लेटर PDF',
    input: { company: 'Northwind Technologies', text: 'OFFER OF EMPLOYMENT\nNorthwind Technologies Pvt Ltd\nDear Candidate, you are appointed as Associate Engineer with a guaranteed salary of ₹85,000 per month.\nA processing fee of ₹4,500 must be deposited before joining.\nSubmit PAN card and bank details immediately.\nHR: careers.northwind.demo@yahoo.com\nPortal: http://northwind-joining.example/offer', email: 'careers.northwind.demo@yahoo.com', website: 'http://northwind-joining.example' } },
];
