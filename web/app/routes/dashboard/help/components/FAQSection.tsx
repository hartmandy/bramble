import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "~/components/ui/accordion";

interface FAQ {
  question: string;
  answer: string;
}

const faqs: FAQ[] = [
  {
    question: "How do I add a new animal to my records?",
    answer:
      "Navigate to the Animals page and click the 'Add Animal' button. Fill in the required information such as species, intake date, and condition. You can also add photos and detailed notes about the animal.",
  },
  {
    question: "Can I track care schedules for my animals?",
    answer:
      "Yes! Use the Schedule feature to create feeding times, medication reminders, and other care tasks. You can set up recurring events and receive notifications for upcoming tasks.",
  },
  {
    question: "How do I invite team members to my center?",
    answer:
      "If you're a center admin, go to the Admin Dashboard and click 'Invite User'. Enter their email address and they'll receive an invitation code to join your center as a rehabber.",
  },
  {
    question: "What's the difference between personal and center animals?",
    answer:
      "Personal animals are visible only to you, while center animals are shared with all team members at your rehabilitation center. Center animals allow for collaborative care and shared record-keeping.",
  },
  {
    question: "How do I create a foster post?",
    answer:
      "Go to the Foster page and click 'Create Post'. Add details about the animal, required care, and any special needs. Your post will be visible to everyone within your center, and any outside rehabbers that have been invited to your board.",
  },
  {
    question: "Can I export my animal records?",
    answer:
      "Yes, you can export individual animal records including their care logs, photos, and notes. Look for the export option in the animal's detail page.",
  },
  {
    question: "How do I update my subscription?",
    answer:
      "Go to your Profile page and scroll to the Subscription section. From there you can update your payment method, download invoices, or cancel your subscription through the subscription management page.",
  },
  {
    question: "Is my data backed up?",
    answer:
      "Yes, all data is automatically backed up and stored securely in the cloud. Your animal records, photos, and notes are safe and accessible from any device. Please note that our features are not built to store your data long term, so we recommend you backup your data regularly by downloading a CSV export of your animal's care logs.",
  },
];

export function FAQSection() {
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Frequently Asked Questions</h2>
        <p className="text-sm text-muted-foreground">
          Find answers to common questions about using Bramble
        </p>
      </div>

      <div className="bg-card border rounded-lg p-6">
        <Accordion type="single" className="space-y-2">
          {faqs.map((faq, index) => (
            <AccordionItem key={index} value={`item-${index}`}>
              <AccordionTrigger className="text-left">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent>
                <p className="text-muted-foreground">{faq.answer}</p>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </div>
  );
}
