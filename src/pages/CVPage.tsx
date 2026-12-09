import { Fragment, ReactNode } from 'react';
import { motion } from 'motion/react';
import { useTranslation, Trans } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Footer } from '../components/Footer';
import { PageHeader } from '../components/PageHeader';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const linkClass = 'text-[#FFCC00] underline decoration-[#FFCC00]/40 underline-offset-4 hover:decoration-[#FFCC00]';
const strongClass = 'text-white font-normal';

// Una secció del CV: el títol a l'esquerra (a sobre, en mòbil) i el contingut a la dreta.
const Section = ({ title, children }: { title: ReactNode; children: ReactNode }) => (
  <section className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-12 border-t border-white/10 pt-8 md:pt-10">
    <h2 className="lg:col-span-3 font-light text-2xl md:text-3xl text-white">{title}</h2>
    <div className="lg:col-span-9 space-y-10">{children}</div>
  </section>
);

// Una entrada (feina, estudis, voluntariat): càrrec, on i quan, i el detall.
const Entry = ({ role, href, place, date, children }: { role: ReactNode; href: string; place: ReactNode; date: ReactNode; children: ReactNode }) => (
  <div>
    <h3 className="font-light text-xl md:text-2xl text-white">{role}</h3>
    <p className="italic text-[#aaa] mt-1 mb-4">
      <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-white/30 underline-offset-4 hover:text-[#FFCC00] transition-colors">{place}</a>
      {' · '}{date}
    </p>
    {children}
  </div>
);

// Línia temporal: una línia vertical fina amb una marca a cada etapa.
// L'etapa actual porta la marca plena en groc; les anteriors, buida en gris.
const Timeline = ({ children }: { children: ReactNode }) => (
  <ol className="relative ml-[5px] border-l border-white/15 space-y-12">{children}</ol>
);

const TimelineItem = ({ current = false, children }: { current?: boolean; children: ReactNode }) => (
  <li className="relative pl-7 md:pl-9">
    <span
      aria-hidden="true"
      className={`absolute -left-[6px] top-[0.55rem] md:top-[0.7rem] w-[11px] h-[11px] rounded-full border ${
        current ? 'bg-[#FFCC00] border-[#FFCC00]' : 'bg-[#0a0a0b] border-[#999]'
      }`}
    />
    {children}
  </li>
);

const List = ({ children }: { children: ReactNode }) => (
  <ul className="space-y-2 text-[#c8c8c8] leading-relaxed [&_strong]:text-white">{children}</ul>
);

const Item = ({ children }: { children: ReactNode }) => (
  <li className="pl-5 relative before:content-['–'] before:absolute before:left-0 before:text-[#777]">{children}</li>
);

const Row = ({ label, children }: { label: ReactNode; children: ReactNode }) => (
  <div className="grid grid-cols-1 sm:grid-cols-[12rem_1fr] gap-x-6 gap-y-0.5 py-2.5 border-b border-white/5 last:border-0">
    <dt className="italic text-[#aaa]">{label}</dt>
    <dd className="text-[#ddd]">{children}</dd>
  </div>
);

const ExperienceItems = ({ id }: { id: string }) => {
  const { t } = useTranslation();
  return (
    <List>
      {(t(`cv.experience.${id}.items`, { returnObjects: true }) as string[]).map((_, i) => (
        <Fragment key={i}>
          <Item>
            <Trans i18nKey={`cv.experience.${id}.items.${i}`}>
              <span /><strong className={strongClass} /><em />
            </Trans>
          </Item>
        </Fragment>
      ))}
    </List>
  );
};

export const CVPage = () => {
  const { t } = useTranslation();
  useDocumentTitle(t('home.links.cv'), t('seo.descriptions.cv'));
  return (
    <div className="min-h-screen text-[#f0f0f0] font-display flex flex-col p-6 md:px-16 md:py-12 lg:px-20 relative z-10 selection:bg-[#FFCC00] selection:text-black">
      <PageHeader
        breadcrumbs={[
          { label: t('breadcrumb.home'), path: '/' },
          { label: t('breadcrumb.cv'), path: '/cv' },
        ]}
        subtitle={t('cv.title')}
      />

      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="flex-grow space-y-12 md:space-y-16 text-[1.05rem]"
      >
        <Section title={<Trans i18nKey="cv.about.title" />}>
          <div className="space-y-4">
            <p className="font-light text-[1.3rem] md:text-[1.55rem] leading-[1.35] text-white">
              <Trans i18nKey="cv.about.p1" components={{ em: <em className="text-[#FFCC00]" /> }} />
            </p>
            <p className="text-[#c8c8c8]"><Trans i18nKey="cv.about.p2" /></p>
          </div>
        </Section>

        <Section title={<Trans i18nKey="cv.skills.title" />}>
          <dl>
            <Row label={<Trans i18nKey="cv.skills.development" />}>Python (FastAPI, Flask, Jinja), SQL, JavaScript, PHP, C++, REST APIs, Git</Row>
            <Row label={<Trans i18nKey="cv.skills.systems" />}>Linux (Debian, Ubuntu, Rocky Linux), Docker, Google Cloud, BigQuery, Proxmox, VMware</Row>
            <Row label={<Trans i18nKey="cv.skills.monitoring" />}>Zabbix, Nagios, Grafana</Row>
            <Row label={<Trans i18nKey="cv.skills.networking" />}>
              <List>
                <Item><em className="text-[#aaa]"><Trans i18nKey="cv.skills.routing" />:</em> BGP, OSPF, MPLS, L2VPN, EVPN, VLAN, QinQ</Item>
                <Item><em className="text-[#aaa]"><Trans i18nKey="cv.skills.access" />:</em> GPON, XGS-PON, DWDM, BNG, IPoE, CGNAT</Item>
                <Item><em className="text-[#aaa]"><Trans i18nKey="cv.skills.services" />:</em> RADIUS, DHCP, DNS, IPAM/DDI (EfficientIP, NetBox), SIP, VoIP</Item>
                <Item><em className="text-[#aaa]"><Trans i18nKey="cv.skills.management" />:</em> SNMP, NetFlow, NETCONF, TR-069, TR-369, ACS (AVSystem)</Item>
                <Item><em className="text-[#aaa]"><Trans i18nKey="cv.skills.security" />:</em> NGFW, anti-DDoS (BGP Blackhole)</Item>
              </List>
            </Row>
            <Row label={<Trans i18nKey="cv.skills.vendors" />}>Huawei, Nokia, Cisco, Palo Alto, Fortinet, MikroTik, ZTE, FiberHome</Row>
          </dl>
        </Section>

        <Section title={<Trans i18nKey="cv.experience.title" />}>
          <Timeline>
            <TimelineItem current>
              <Entry role={<Trans i18nKey="cv.experience.adamo.role" />} href="https://adamo.es" place={<Trans i18nKey="cv.experience.adamo.company" />} date={<Trans i18nKey="cv.experience.adamo.date" />}>
                <ExperienceItems id="adamo" />
              </Entry>
            </TimelineItem>
            <TimelineItem>
              <Entry role={<Trans i18nKey="cv.experience.vera.role" />} href="https://somvera.cat" place={<Trans i18nKey="cv.experience.vera.company" />} date={<Trans i18nKey="cv.experience.vera.date" />}>
                <ExperienceItems id="vera" />
              </Entry>
            </TimelineItem>
            <TimelineItem>
              <Entry role={<Trans i18nKey="cv.experience.adamo_noc.role" />} href="https://adamo.es" place={<Trans i18nKey="cv.experience.adamo_noc.company" />} date={<Trans i18nKey="cv.experience.adamo_noc.date" />}>
                <ExperienceItems id="adamo_noc" />
              </Entry>
            </TimelineItem>
          </Timeline>
        </Section>

        <Section title={<Trans i18nKey="cv.education.title" />}>
          <Timeline>
            <TimelineItem>
              <Entry role={<Trans i18nKey="cv.education.degree" />} href="https://www.upc.edu" place={<Trans i18nKey="cv.education.university" />} date={<Trans i18nKey="cv.education.date" />}>
                <div className="space-y-2 text-[#c8c8c8] leading-relaxed [&_strong]:text-white">
                  <p className="italic"><Trans i18nKey="cv.education.major" /></p>
                  <p>
                    <Trans
                      i18nKey="cv.education.thesis"
                      components={{
                        1: <strong className={strongClass} />,
                        3: <a href="https://upcommons.upc.edu/handle/2117/344879" target="_blank" rel="noopener noreferrer" className={linkClass} />,
                      }}
                    />
                  </p>
                </div>
              </Entry>
            </TimelineItem>
          </Timeline>
        </Section>

        <Section title={<Trans i18nKey="cv.volunteering.title" />}>
          <Entry role={<Trans i18nKey="cv.volunteering.radio.role" />} href="https://radiovoltrega.com" place={<Trans i18nKey="cv.volunteering.radio.company" />} date={<Trans i18nKey="cv.volunteering.radio.date" />}>
            <List>
              <Item><Trans i18nKey="cv.volunteering.radio.item1" /></Item>
              <Item><Trans i18nKey="cv.volunteering.radio.item2" /></Item>
              <Item>
                <Trans i18nKey="cv.volunteering.radio.item3">
                  Co-presentador del programa <a href="https://radiovoltrega.com/endramaliats" target="_blank" rel="noopener noreferrer" className={linkClass}>Endramaliats</a>.
                </Trans>
              </Item>
            </List>
          </Entry>
          <Entry role={<Trans i18nKey="cv.volunteering.photography.role" />} href="https://afvoltreganes.cat" place={<Trans i18nKey="cv.volunteering.photography.company" />} date={<Trans i18nKey="cv.volunteering.photography.date" />}>
            <List>
              <Item><Trans i18nKey="cv.volunteering.photography.item1">Portfolio available at <Link to="/photos" className={linkClass}>casellas.cat</Link>.</Trans></Item>
            </List>
          </Entry>
        </Section>

        <Section title={<Trans i18nKey="cv.languages.title" />}>
          <dl>
            <Row label={<Trans i18nKey="cv.languages.catalan" />}><Trans i18nKey="cv.languages.native" /></Row>
            <Row label={<Trans i18nKey="cv.languages.spanish" />}><Trans i18nKey="cv.languages.native" /></Row>
            <Row label={<Trans i18nKey="cv.languages.english" />}><Trans i18nKey="cv.languages.advanced" /></Row>
            <Row label={<Trans i18nKey="cv.others.driving" />}><Trans i18nKey="cv.others.license_b" /></Row>
          </dl>
        </Section>
      </motion.main>

      <Footer />
    </div>
  );
};
