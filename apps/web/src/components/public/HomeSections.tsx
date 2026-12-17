import Link from 'next/link'
import { PublicImage } from './PublicImage'
import { ExpandableAbout } from './ExpandableAbout'
import type {
  ActivityRow,
  BranchRow,
  GalleryRow,
  HomeData,
  LeadershipRow,
  NewsRow,
} from '@/lib/public-api'

type PhilosophyElement = {
  id: string
  icon: string
  title: string
  description: string
}

const PHILOSOPHY_PREVIEW: PhilosophyElement[] = [
  {
    id: 'lingkaran',
    icon: '/brand/philosophy/01_LOGO_DAN_LAMBANG/08_emblem_lingkaran_merah.webp',
    title: 'Lingkaran Bertuliskan Arab',
    description: 'Tekad bulat bersatu untuk mewujudkan mimpi di dalam maupun luar negeri.',
  },
  {
    id: 'globe',
    icon: '/brand/philosophy/03_ILUSTRASI/10_globe_bumi.webp',
    title: 'Globe / Bumi',
    description: 'Jangkauan global dan wawasan internasional alumni.',
  },
  {
    id: 'crown',
    icon: '/brand/philosophy/02_ORNAMEN/11_ornamen_mahkota_emas.webp',
    title: 'Mahkota Emas',
    description: 'Kemuliaan, kehormatan, dan prestasi di setiap bidang.',
  },
  {
    id: 'ribbon',
    icon: '/brand/philosophy/02_ORNAMEN/16_ribbon_alumni_ke_58.webp',
    title: 'Ribbon ALUMNI KE-58',
    description: 'Mengikat elemen jadi satu: hormat masa lalu, bangun masa depan.',
  },
]

function PhilosophyStrip() {
  return (
    <section className="public-section philosophy-strip" aria-labelledby="philosophy-strip-heading">
      <div className="public-container">
        <div className="philosophy-strip-head">
          <h2 id="philosophy-strip-heading" className="philosophy-strip-title">
            Filosofi Lambang
          </h2>
          <p className="philosophy-strip-subtitle">Filosofi di balik setiap simbol</p>
        </div>
        <div className="philosophy-strip-grid">
          {PHILOSOPHY_PREVIEW.map((element) => (
            <article key={element.id} className="philosophy-strip-card">
              <div className="philosophy-strip-icon">
                <img src={element.icon} alt="" aria-hidden="true" loading="lazy" />
              </div>
              <h3 className="philosophy-strip-card-title">{element.title}</h3>
              <p className="philosophy-strip-card-desc">{element.description}</p>
            </article>
          ))}
        </div>
        <div className="philosophy-strip-action">
          <Link className="public-button public-button-gold" href="/profil">
            Lihat Filosofi Lengkap →
          </Link>
        </div>
      </div>
    </section>
  )
}

type SectionData = Record<string, unknown>

function text(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function array<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : []
}

function date(value: string | null | undefined): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(value))
}

function Shell({
  heading,
  intro,
  children,
  empty,
}: {
  heading: string
  intro?: string
  children: React.ReactNode
  empty?: boolean
}) {
  return (
    <section className="public-section">
      <div className="public-container">
        {heading ? <h2>{heading}</h2> : null}
        {intro ? <p className="public-meta mb-4">{intro}</p> : null}
        {empty ? <p className="public-empty">Belum ada konten pada section ini.</p> : children}
      </div>
    </section>
  )
}

function Hero({
  data,
  siteName,
  tagline,
  variant,
}: {
  data: SectionData
  siteName: string
  tagline: string | null
  variant?: string
}) {
  const curtains = variant === 'curtains'
  const logoUrl = text(data.logoUrl)
  const primary = text(data.ctaLabel)
  const secondary = text(data.secondaryCtaLabel)
  return (
    <section className={`public-hero${curtains ? ' hero-curtains' : ''}`}>
      {curtains ? (
        <>
          <img
            className="hero-curtain-img hero-curtain-left"
            src="/left-curtain-trimmed.png"
            alt=""
            aria-hidden="true"
          />
          <img
            className="hero-curtain-img hero-curtain-right"
            src="/right-curtain-trimmed.png"
            alt=""
            aria-hidden="true"
          />
        </>
      ) : null}
      <div className="public-container hero-content">
        <img
          className="hero-emblem-img"
          src={logoUrl || '/brand/logo-transparan.webp'}
          alt={logoUrl ? text(data.logoAlt) || siteName : `Lambang ${siteName}`}
        />
        <p className="hero-greeting">{text(data.greeting) || tagline || siteName}</p>
        {text(data.arabicHeadline) ? (
          <p className="hero-arabic" lang="ar" dir="rtl">
            {text(data.arabicHeadline)}
          </p>
        ) : null}
        {text(data.kicker) ? <p className="hero-kicker">{text(data.kicker)}</p> : null}
        <h1 className="hero-title">{text(data.heading) || siteName}</h1>
        {text(data.subheading) ? <p className="hero-subheading">{text(data.subheading)}</p> : null}
        {text(data.quote) ? (
          <p className="hero-quote">“{text(data.quote)}”</p>
        ) : text(data.motto) ? (
          <p className="quote-text hero-quote">{text(data.motto)}</p>
        ) : null}
        {primary || secondary ? (
          <div className="hero-actions">
            {primary ? (
              <Link className="public-button public-button-gold" href={text(data.ctaUrl) || '/'}>
                {primary}
              </Link>
            ) : null}
            {secondary ? (
              <Link
                className="public-button public-button-maroon"
                href={text(data.secondaryCtaUrl) || '/galeri'}
              >
                {secondary}
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}

function About({ data }: { data: SectionData }) {
  const summary = text(data.summaryHtml)
  const description = text(data.descriptionHtml)
  const history = text(data.historyHtml)
  return (
    <Shell
      heading={text(data.heading) || 'Tentang Kami'}
      intro={text(data.intro)}
      empty={!summary && !description && !history}
    >
      <ExpandableAbout
        summaryHtml={summary || description}
        descriptionHtml={summary ? description : ''}
        historyHtml={history}
      />
    </Shell>
  )
}

function VisionMission({ data }: { data: SectionData }) {
  const missions = array<string>(data.missions).filter(
    (item) => typeof item === 'string' && item.trim(),
  )
  return (
    <Shell
      heading={text(data.heading) || 'Visi & Misi'}
      empty={!text(data.vision) && missions.length === 0}
    >
      <div className="public-prose" dangerouslySetInnerHTML={{ __html: text(data.vision) }} />
      {missions.length > 0 ? (
        <ol className="public-prose mt-3">
          {missions.map((mission, index) => (
            <li key={index}>{mission}</li>
          ))}
        </ol>
      ) : null}
      {text(data.quote) ? <p className="quote-text mt-4">“{text(data.quote)}”</p> : null}
    </Shell>
  )
}

function Leadership({ data, members }: { data: SectionData; members: LeadershipRow[] }) {
  return (
    <Shell
      heading={text(data.heading) || 'Struktur Organisasi'}
      intro={text(data.intro)}
      empty={members.length === 0}
    >
      <div className="public-grid public-grid-2 lg:public-grid-3">
        {members.map((member) => (
          <div className="public-card" key={member.id}>
            {member.photoMedia ? (
              <PublicImage media={member.photoMedia} variant="card" alt={member.name} />
            ) : null}
            <div className="public-card-body">
              <h3>{member.name}</h3>
              <p className="public-meta">{member.position}</p>
              {member.bio ? <p className="mt-2 text-sm">{member.bio}</p> : null}
            </div>
          </div>
        ))}
      </div>
    </Shell>
  )
}

function youtubeId(url: string): string | null {
  const match = url.match(/(?:watch\?v=|youtu\.be\/|embed\/)([\w-]{11})/i)
  return match ? match[1] : null
}

function Statistics({ data }: { data: SectionData }) {
  const items = array<{ label?: unknown; value?: unknown; suffix?: unknown }>(data.items)
  const quotes = array<{ name?: unknown; role?: unknown; text?: unknown }>(data.quotes)
  const videoId = youtubeId(text(data.videoUrl))
  return (
    <Shell
      heading={text(data.heading) || 'Statistik'}
      intro={text(data.intro)}
      empty={items.length === 0 && quotes.length === 0 && !videoId}
    >
      {items.length > 0 ? (
        <div className="public-grid public-grid-4">
          {items.map((item, index) => (
            <div className="public-card public-card-body text-center" key={index}>
              <p className="stat-value">
                {text(item.value)}
                {text(item.suffix)}
              </p>
              <p className="public-meta">{text(item.label)}</p>
            </div>
          ))}
        </div>
      ) : null}
      {videoId ? (
        <div className="home-video">
          <a
            className="home-video-frame"
            href={text(data.videoUrl)}
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
              alt="Thumbnail video profil Respectable Generation"
              loading="lazy"
            />
            <span className="home-video-play" aria-hidden="true">
              ▶
            </span>
            <span className="home-video-badge">Tonton di YouTube</span>
          </a>
        </div>
      ) : null}
      {quotes.length > 0 ? (
        <div className="leader-quotes">
          <div className="leader-quotes-head">
            <p className="leader-quotes-kicker">Pesan & Nasehat Pimpinan</p>
            <h3 className="leader-quotes-title">Cerminan untuk Generasi Kita</h3>
          </div>
          <div className="leader-quotes-grid">
            {quotes.map((quote, index) => (
              <blockquote className="leader-quote" key={index}>
                <span className="leader-quote-mark" aria-hidden="true">
                  “
                </span>
                <p className="leader-quote-text">{text(quote.text)}</p>
                <footer className="leader-quote-footer">
                  <span className="leader-quote-name">{text(quote.name)}</span>
                  <span className="leader-quote-role">{text(quote.role)}</span>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      ) : null}
    </Shell>
  )
}

function News({ data, rows }: { data: SectionData; rows: NewsRow[] }) {
  return (
    <Shell
      heading={text(data.heading) || 'Berita'}
      intro={text(data.intro)}
      empty={rows.length === 0}
    >
      <div className="news-grid">
        {rows.map((row) => (
          <article className="news-card" key={row.id}>
            {row.coverMedia ? (
              <Link
                className="news-card-media"
                href={`/berita/${row.slug}`}
                tabIndex={-1}
                aria-hidden="true"
              >
                <PublicImage media={row.coverMedia} alt={row.title} />
              </Link>
            ) : null}
            <div className="news-card-body">
              <h3 className="news-card-title">
                <Link href={`/berita/${row.slug}`}>{row.title}</Link>
              </h3>
              {row.excerpt ? <p className="news-card-excerpt">{row.excerpt}</p> : null}
              <Link className="news-card-more" href={`/berita/${row.slug}`}>
                Baca Selengkapnya
              </Link>
              <p className="news-card-date">
                <span aria-hidden="true">🕑</span> {date(row.publishedAt)}
              </p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4">
        <Link className="public-button" href="/berita">
          Lihat semua berita
        </Link>
      </p>
    </Shell>
  )
}

function Activities({ data, rows }: { data: SectionData; rows: ActivityRow[] }) {
  return (
    <Shell
      heading={text(data.heading) || 'Kegiatan'}
      intro={text(data.intro)}
      empty={rows.length === 0}
    >
      <div className="news-grid">
        {rows.map((row) => (
          <article className="news-card" key={row.id}>
            {row.coverMedia ? (
              <Link className="news-card-media" href={`/kegiatan/${row.slug}`} tabIndex={-1} aria-hidden="true">
                <PublicImage media={row.coverMedia} alt={row.title} />
              </Link>
            ) : null}
            <div className="news-card-body">
              <h3 className="news-card-title">
                <Link href={`/kegiatan/${row.slug}`}>{row.title}</Link>
              </h3>
              {row.summary ? <p className="news-card-excerpt">{row.summary}</p> : null}
              <Link className="news-card-more" href={`/kegiatan/${row.slug}`}>
                Baca Selengkapnya
              </Link>
              <p className="news-card-date">
                <span aria-hidden="true">🕑</span> {date(row.startAt)}
                {row.location ? ` · ${row.location}` : ""}
              </p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4">
        <Link className="public-button" href="/kegiatan">
          Lihat semua kegiatan
        </Link>
      </p>
    </Shell>
  )
}

function Galleries({ data, rows }: { data: SectionData; rows: GalleryRow[] }) {
  return (
    <Shell
      heading={text(data.heading) || 'Galeri'}
      intro={text(data.intro)}
      empty={rows.length === 0}
    >
      <div className="public-grid public-grid-3">
        {rows.map((row) => (
          <article className="public-card" key={row.id}>
            {row.coverMedia ? <PublicImage media={row.coverMedia} alt={row.title} /> : null}
            <div className="public-card-body">
              <h3>
                <Link href={`/galeri/${row.slug}`}>{row.title}</Link>
              </h3>
              {row._count ? <p className="public-meta">{row._count.items} foto</p> : null}
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4">
        <Link className="public-button" href="/galeri">
          Lihat semua galeri
        </Link>
      </p>
    </Shell>
  )
}

function Branches({ data, rows }: { data: SectionData; rows: BranchRow[] }) {
  return (
    <Shell
      heading={text(data.heading) || 'Cabang'}
      intro={text(data.intro)}
      empty={rows.length === 0}
    >
      <div className="public-grid public-grid-3">
        {rows.map((row) => (
          <article className="public-card" key={row.id}>
            {row.imageMedia ? <PublicImage media={row.imageMedia} alt={row.name} /> : null}
            <div className="public-card-body">
              <h3>
                <Link href={`/cabang/${row.slug}`}>{row.name}</Link>
              </h3>
              <p className="public-meta">{row.region}</p>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-4">
        <Link className="public-button" href="/cabang">
          Lihat semua cabang
        </Link>
      </p>
    </Shell>
  )
}

function Contact({ data }: { data: SectionData }) {
  const socialLinks = array<{ platform?: unknown; label?: unknown; url?: unknown }>(
    data.socialLinks,
  )
  const hasContent = Boolean(
    text(data.email) || text(data.phone) || text(data.address) || socialLinks.length > 0,
  )
  return (
    <Shell heading={text(data.heading) || 'Kontak'} intro={text(data.intro)} empty={!hasContent}>
      <div className="public-grid public-grid-2">
        <div>
          {text(data.email) ? <p>Email: {text(data.email)}</p> : null}
          {text(data.phone) ? <p>Telepon: {text(data.phone)}</p> : null}
          {text(data.whatsapp) ? <p>WhatsApp: {text(data.whatsapp)}</p> : null}
          {text(data.address) ? <p>Alamat: {text(data.address)}</p> : null}
          {socialLinks.length > 0 ? (
            <p className="mt-2">
              {socialLinks.map((link, index) => (
                <a
                  key={index}
                  className="mr-3"
                  href={text(link.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {text(link.label) || text(link.platform)}
                </a>
              ))}
            </p>
          ) : null}
        </div>
        {text(data.mapEmbedUrl) ? (
          <iframe
            title="Peta lokasi"
            src={text(data.mapEmbedUrl)}
            className="h-64 w-full rounded border-0"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
          />
        ) : null}
      </div>
    </Shell>
  )
}

export function HomeSections({
  data,
  siteName,
  tagline,
  heroVariant,
}: {
  data: HomeData
  siteName: string
  tagline: string | null
  heroVariant?: string
}) {
  const sections = data.sections
  const collections = data.collections
  const parts: React.ReactNode[] = []

  const push = (key: string, node: React.ReactNode) => {
    if (sections[key]) parts.push(<div key={key}>{node}</div>)
  }

  push(
    'hero',
    <Hero data={sections.hero!} siteName={siteName} tagline={tagline} variant={heroVariant} />,
  )
  push('about', <About data={sections.about!} />)
  parts.push(<PhilosophyStrip key="philosophy_strip" />)
  push('vision_mission', <VisionMission data={sections.vision_mission!} />)
  push('leadership', <Leadership data={sections.leadership!} members={collections.leadership} />)
  push('statistics', <Statistics data={sections.statistics!} />)
  push('gallery', <Galleries data={sections.gallery!} rows={collections.galleries} />)
  push('activities', <Activities data={sections.activities!} rows={collections.activities} />)
  push('branches', <Branches data={sections.branches!} rows={collections.branches} />)
  push('news', <News data={sections.news!} rows={collections.news} />)
  push('contact', <Contact data={sections.contact!} />)

  if (parts.length === 0) {
    return (
      <section className="public-section">
        <div className="public-container">
          <p className="public-empty">Belum ada section yang dipublikasikan untuk website ini.</p>
        </div>
      </section>
    )
  }
  return <>{parts}</>
}
