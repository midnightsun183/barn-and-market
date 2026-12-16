export interface NoticeData {
  claim_code: { farm: string; code: string; minutes: number };
  claim_result: { farm: string; approved: boolean };
  removal_result: { farm: string; approved: boolean };
  team_claim: { farm: string };
  team_removal: { farm: string };
  team_contact: { email: string; message: string };
}
export type NoticeKind = keyof NoticeData;
export interface Email {
  subject: string;
  text: string;
  replyTo?: string;
}

const templates: { [K in NoticeKind]: (d: NoticeData[K], site: Site) => Email } = {
  claim_code: (d, site) => ({
    subject: `Your code to claim ${d.farm}`,
    text: `Someone asked to manage the page for ${d.farm} on ${site.name}.\n\nIf that was you, enter this code: ${d.code}\nIt works for ${d.minutes} minutes.\n\nIf you didn't ask for this, don't share the code. Nothing will change. To take the listing down, visit ${site.url}/claim`,
  }),
  claim_result: (d, site) => ({
    subject: d.approved ? `${d.farm} is yours to manage` : `About your claim for ${d.farm}`,
    text: d.approved
      ? `We've confirmed your claim. You can now edit the page for ${d.farm}:\n${site.url}/sell`
      : `We couldn't confirm that you run ${d.farm}. If you think that's a mistake, tell us more here:\n${site.url}/contact`,
  }),
  removal_result: (d, site) => ({
    subject: `About your request to remove ${d.farm}`,
    text: d.approved
      ? `We've removed ${d.farm} from ${site.name}, and it won't be added again.`
      : `We haven't removed ${d.farm}. If you run this farm, please tell us more here:\n${site.url}/contact`,
  }),
  team_claim: (d, site) => ({ subject: `Claim to review: ${d.farm}`, text: `${site.url}/admin` }),
  team_removal: (d, site) => ({ subject: `Removal request: ${d.farm}`, text: `${site.url}/admin` }),
  team_contact: (d) => ({ subject: `Message from ${d.email}`, text: d.message, replyTo: d.email }),
};

export interface Site {
  name: string;
  url: string;
}
export function renderNotice(kind: string, data: unknown, site: Site): Email {
  const template = templates[kind as NoticeKind] as ((d: unknown, s: Site) => Email) | undefined;
  if (!template) throw new Error(`No template for notice "${kind}"`);
  const email = template(data, site);
  return { ...email, subject: email.subject.replace(/[\r\n]+/g, " ").slice(0, 180) };
}
