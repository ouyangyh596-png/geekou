import { useInquiryTurnstile } from './use-inquiry-turnstile.js';
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Layers, Factory, FlaskConical, Workflow, ScanLine, GraduationCap, ArrowUpRight, ArrowLeft, ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import './styles.css';
import './polish.css';
import './mobile.css';
import './chinese.css';
import './home-module-motion.css';
import { installHomeModuleMotion } from './home-module-motion.js';
import { useIsMobile } from './use-is-mobile.js';
import { useRevealMotion } from './use-reveal-motion.js';
import PPFLayerAnimation from './components/PPFLayerAnimation.jsx';
import { catalogProducts } from './catalog.js';
import { brochureSeries } from './brochure-data.js';
import { contactDetails as englishContactDetails } from './content/company.js';
import { readInquiryError, localizeInquiryError } from './inquiry-errors.js';
import { decideHashNavigation, isHomeRoute } from './scroll-navigation.js';
import { useLanguage } from './language.js';
import { familyMedia, homeMedia } from './media-manifest.js';
import { categoryOrder } from './category-order.js';
import { createTouchGesture, createWheelGesture } from './product-wheel-navigation.js';
import PPFSeries from './components/PPFSeries.jsx';
import CategoryMedia from './components/CategoryMedia.jsx';
import DecorativeApplications from './components/DecorativeApplications.jsx';
import { specificationValue, numericSpecificationColumns, overviewColumns } from './product-specs.js';
import LanguagePicker from './components/LanguagePicker.jsx';
import TvcShowcase from './components/TvcShowcase.jsx';
import PreviewBoundary from './components/PreviewBoundary.jsx';
import { classicColours, DEFAULT_CLASSIC_COLOUR } from './cybertruck-colours.js';
const LazyCybertruckViewer = React.lazy(() => import('./components/CybertruckViewer.jsx'));
const LazyPrintableWrapConfigurator = React.lazy(() => import('./components/PrintableWrapConfigurator.jsx'));
function CybertruckViewer(props) {
  const { content } = useLanguage();
  return <PreviewBoundary copy={content.cybertruck}><React.Suspense fallback={<div className="cybertruck-viewer viewer-placeholder" role="status"><img src={familyMedia['super-chrome-film'].preview} alt={content.cybertruck.previewAlt} /><span>{content.cybertruck.loading}</span></div>}><LazyCybertruckViewer {...props} /></React.Suspense></PreviewBoundary>;
}
function PrintableWrapConfigurator() {
  const { content } = useLanguage();
  return <PreviewBoundary copy={content.cybertruck}><React.Suspense fallback={<section className="printable-wrap-config printable-wrap-placeholder reveal" role="status">{content.cybertruck.loadingStudio}</section>}><LazyPrintableWrapConfigurator /></React.Suspense></PreviewBoundary>;
}

const products = catalogProducts;

const categories = categoryOrder.map(slug => [slug, brochureSeries[slug]]).map(([slug, info]) => ({
  slug,
  name: info.displayName,
  description: info.intro,
  info
}));

function useCategories() {
  const { content } = useLanguage();
  return categories.map(category => {
    const translated = content.categories[category.slug];
    return {...category,name:translated.displayName,description:translated.intro,info:{...category.info,eyebrow:translated.eyebrow,intro:translated.intro,series:category.info.series.map((_,index) => [translated.series[index].name,translated.series[index].description])}};
  });
}

function productDescription(product) {
  return product.description;
}

function Logo() {
  return <a className="logo" href="#top"><img src="/so-fine-logo.svg" alt="SO-FINE" /></a>;
}

function ProductDirectory({ categories, label, onNavigate }) {
  const { content } = useLanguage();
  return <div className="product-nav-item">
    <a className="nav-link" href="#products" onClick={event => onNavigate('#products', event)}>{label}<ChevronDown className="nav-chevron" size={14} aria-hidden="true" /></a>
    <div className="product-directory" aria-label={content.navigation.families}>
      <span className="product-directory-label">{content.navigation.families}</span>
      <ul>
        {categories.map(category => <li key={category.slug}><a href={`#category=${category.slug}`} onClick={event => onNavigate(`#category=${category.slug}`, event)}><span className="product-directory-marker" aria-hidden="true" />{category.name}</a></li>)}
      </ul>
    </div>
  </div>;
}

function Header() {
  const [open, setOpen] = useState(false);
  const { content, t } = useLanguage();
  const categories = useCategories();
  const go = (target, event) => {
    setOpen(false);
    if (window.location.hash === target) {
      event.preventDefault();
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  };
  return <header className="header"><div className="header-inner container">
    <Logo />
    <nav id="primary-navigation" className={open ? 'nav-open' : ''}>
      <ProductDirectory categories={categories} label={t('products')} onNavigate={go} />
      <a className="nav-link" href="#technology" onClick={event => go('#technology', event)}>{t('technology')}</a>
      <a className="nav-link" href="#company" onClick={event => go('#company', event)}>{t('company')}</a>
      <a className="nav-link" href="#contact" onClick={event => go('#contact', event)}>{t('contact')}</a>
    </nav>
    <div className="header-actions">
      <LanguagePicker />
      <a className="header-cta" href="#contact" onClick={event => go('#contact', event)}>{t('talk')} <ArrowUpRight size={15} /></a>
    </div>
    <button className="menu" type="button" aria-label={open ? content.navigation.closeLabel : content.navigation.openLabel} aria-expanded={open} aria-controls="primary-navigation" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
  </div></header>;
}

function Lines({ text }) {
  return <>{text.split('\n').map((line, index) => <React.Fragment key={line}>{line}{index === 0 && <br />}</React.Fragment>)}</>;
}

function ContactForm() {
  const { content, lang } = useLanguage();
  const contactDetails = englishContactDetails;
  const formRef = useRef(null);
  const websiteKey = import.meta.env.VITE_WEB3FORMS_KEY?.trim();
  const turnstileKey = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim();
  const challenge = useInquiryTurnstile(turnstileKey, lang);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [noticeFailed, setNoticeFailed] = useState(false);
  const zh = lang === 'zh';
  useEffect(() => { for (const field of formRef.current?.elements || []) field.setCustomValidity?.(''); }, [lang]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const fallbackError = `${content.contact.errorPrefix} ${contactDetails.email}.`;
  const submit = async event => {
    event.preventDefault();
    if (!privacyAccepted || (turnstileKey && !challenge.token)) return;
    setState('sending');
    setNoticeFailed(false);
    setError('');
    try {
      const response = await fetch('/api/inquiry', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...form, privacyAccepted, turnstileToken: challenge.token }) });
      if (!response.ok) {
        setError(await readInquiryError(response, fallbackError));
        setState('error');
        return;
      }
      const saved = await response.json();
      if (websiteKey && Number.isInteger(saved.id) && saved.id > 0) {
        try {
          const notice = await fetch('https://api.web3forms.com/submit', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            redirect: 'error',
            signal: AbortSignal.timeout(5000),
            body: JSON.stringify({
              access_key: websiteKey, from_name: 'SO-FINE Website',
              name: form.name, email: form.email,
              subject: `Website inquiry: ${form.subject}`, message: form.message
            })
          });
          setNoticeFailed(!notice.ok || (await notice.json()).success !== true);
        } catch {
          setNoticeFailed(true);
        }
      }
      setPrivacyAccepted(false);
      setState('sent');
      setForm({ name: '', email: '', phone: '', subject: '', message: '', website: '' });
    } catch {
      setError(fallbackError);
      setState('error');
    } finally {
      if (turnstileKey) challenge.reset();
    }
  };
  return <form ref={formRef} className="inquiry-form" onSubmit={submit} onInvalid={event => {
    if (lang === 'zh') event.target.setCustomValidity(event.target.validity.typeMismatch ? '请输入有效的电子邮箱地址。' : '请填写此项。');
  }} onInput={event => event.target.setCustomValidity?.('')}>
    <div className="form-heading"><span className="kicker">{content.contact.formKicker}</span><p>{content.contact.formIntroduction}</p></div>
    <div className="form-grid">
      <label>{content.contact.nameLabel}<input required maxLength="120" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} /></label>
      <label>{content.contact.emailLabel}<input required type="email" maxLength="254" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} /></label>
      <label>{content.contact.phoneLabel}<input maxLength="60" value={form.phone} onChange={event => setForm({ ...form, phone: event.target.value })} /></label>
      <label>{content.contact.subjectLabel}<input required maxLength="200" value={form.subject} onChange={event => setForm({ ...form, subject: event.target.value })} /></label>
    </div>
    <label className="inquiry-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={event => setForm({ ...form, website: event.target.value })} /></label>
    <label>{content.contact.messageLabel}<textarea required rows="4" maxLength="5000" value={form.message} onChange={event => setForm({ ...form, message: event.target.value })} /></label>
    <div className="form-actions inquiry-actions">
      <button type="submit" disabled={state === 'sending' || Boolean(turnstileKey && !challenge.token)}>{state === 'sending' ? content.contact.sendingLabel : content.contact.sendLabel} <ArrowUpRight size={16} /></button>
      <div className="inquiry-privacy">
        <label className="inquiry-consent"><input type="checkbox" required checked={privacyAccepted} onChange={event => setPrivacyAccepted(event.target.checked)} />{zh ? '我已阅读并同意询盘隐私政策' : 'I have read and agree to the inquiry privacy policy'}</label>
        <button className="inquiry-privacy-link" type="button" aria-expanded={privacyOpen} aria-controls="inquiry-privacy-details" onClick={() => setPrivacyOpen(!privacyOpen)}>{zh ? '查看说明' : 'Privacy notice'}</button>
      </div>
      {turnstileKey && <div className="inquiry-verification"><div ref={challenge.container} />{challenge.failed && <span className="form-error" role="status">{zh ? '人机验证未能加载，请刷新页面后重试。' : 'Security check could not load. Please refresh and try again.'}</span>}</div>}
    </div>
    <div className="inquiry-result" aria-live="polite">
      {state === 'sent' && <span className="form-success">{noticeFailed ? (zh ? '询盘已保存，邮件通知暂未发出。请勿重复提交。' : 'Your inquiry was saved, but the email notification could not be sent. Please do not resubmit.') : content.contact.successMessage}</span>}
      {state === 'error' && <span className="form-error">{localizeInquiryError(error || fallbackError, lang)}</span>}
    </div>
    <div id="inquiry-privacy-details" className="inquiry-privacy-details" hidden={!privacyOpen}>
      {zh ? 'SO-FINE 使用你填写的姓名、电子邮箱、可选电话、主题和留言来处理及回复询盘。询盘保存在 Cloudflare 网站后台。' : 'SO-FINE uses your name, email address, optional phone number, subject and message to handle and respond to your inquiry. Your inquiry is stored in the website’s Cloudflare backend.'}
      {websiteKey && (zh ? ' 我们会通过 Web3Forms 将你的姓名、电子邮箱、主题和留言发送至我们的企业邮箱，电话不会发送给 Web3Forms。Web3Forms 也会保留提交副本。' : ' We use Web3Forms to send your name, email address, subject and message to our company inbox. We do not send your phone number to Web3Forms. Web3Forms also retains a copy of those submission details.')}
      {' '}<a href={zh ? '/privacy.html#zh' : '/privacy.html'} target="_blank" rel="noopener noreferrer">{zh ? '查看完整隐私政策' : 'Read the full privacy policy'}</a>{zh ? '。' : '.'}
      {websiteKey && <> <a href="https://web3forms.com/privacy" target="_blank" rel="noopener noreferrer">{zh ? 'Web3Forms 隐私政策' : 'Web3Forms privacy policy'}</a>{zh ? '。' : '.'}</>}
      {turnstileKey && (zh ? ' 我们使用 Cloudflare Turnstile 防止垃圾提交。' : ' We use Cloudflare Turnstile to prevent automated submissions.')}
      {' '}{zh ? '如有疑问，请联系' : ' For questions, contact'} <a href={`mailto:${contactDetails.email}`}>{contactDetails.email}</a>{zh ? '。' : '.'}
    </div>
  </form>;
}

function AdminPage() {
  const { lang } = useLanguage();
  const label = (en, zh) => lang === 'zh' ? zh : en;
  const [token, setToken] = useState(() => localStorage.getItem('sofine-admin-token') ?? '');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const load = async () => {
    if (!token.trim()) {
      setError(label('Enter an admin token.', '请输入管理员令牌。'));
      return;
    }
    localStorage.setItem('sofine-admin-token', token);
    const response = await fetch('/api/inquiries', { headers: { 'x-admin-token': token } });
    const data = await response.json();
    if (!response.ok) return setError(lang === 'zh' ? '无法读取咨询，请检查管理员令牌。' : data.error);
    setError('');
    setItems(data.inquiries);
  };
  const update = async (id, status) => {
    if (!token.trim()) return setError(label('Enter an admin token.', '请输入管理员令牌。'));
    await fetch('/api/inquiries/' + id, { method: 'PATCH', headers: { 'Content-Type': 'application/json', 'x-admin-token': token }, body: JSON.stringify({ status }) });
    load();
  };
  return <main className="admin-page"><Header /><div className="admin-inner">
    <p className="kicker">{label('INTERNAL CRM', '内部客户管理')}</p><h1>{label('Inquiry ', '咨询')}<em>{label('inbox.', '收件箱。')}</em></h1>
    <div className="admin-login"><input value={token} onChange={event => setToken(event.target.value)} placeholder={label('Admin token', '管理员令牌')} /><button onClick={load}>{label('Load inquiries', '加载咨询')}</button></div>
    {error && <p className="form-error">{error}</p>}
    <div className="inquiry-list">{items.map(item => <article key={item.id}><div><small>{new Date(item.created_at).toLocaleString()}</small><h2>{item.subject}</h2><p>{item.message}</p></div><aside><b>{item.name}</b><a href={'mailto:' + item.email}>{item.email}</a><span>{item.phone}</span><select value={item.status} onChange={event => update(item.id, event.target.value)}><option value="new">{label('new', '新咨询')}</option><option value="read">{label('read', '已读')}</option><option value="replied">{label('replied', '已回复')}</option><option value="archived">{label('archived', '已归档')}</option></select></aside></article>)}{!items.length && !error && <p>{label('No inquiries yet.', '暂无咨询。')}</p>}</div>
  </div></main>;
}

function Home() {
  const isMobile = useIsMobile();
  const { content, lang } = useLanguage();
  const companyProfile = content.company;
  const capabilities = content.technology.capabilities.map(({name,description},index) => [String(index+1).padStart(2,'0'),name,description]);
  const contactDetails = {...englishContactDetails, ...Object.fromEntries(['factoryName','factoryAddress','salesName','salesAddress'].map(key => [key,content.contact[key]]))};
  const [technologyTitleLead, technologyTitleEmphasis] = content.technology.title.split('\n');
  const [contactTitleLead, contactTitleEmphasis] = content.contact.title.split('\n');
  const homeRef = useRef(null);
  useEffect(() => installHomeModuleMotion(homeRef.current), [lang, isMobile]);
  useRevealMotion(homeRef, [lang, isMobile]);
  return <main ref={homeRef} className={isMobile ? 'home-page is-mobile' : 'home-page'}>
    <Header />
    <TvcShowcase />
    <section className="landing"><div className="landing-copy container"><div className="landing-brand-lockup"><h1 className="landing-title reveal headline-reveal">{content.home.heroTitle}</h1><p className="landing-subtitle">{content.home.heroSubtitle}</p><a className="landing-product-button" href="#category=super-chrome-film">{content.home.heroAction} <ArrowUpRight size={16} /></a></div></div><div className="landing-image"><video className="landing-video" autoPlay muted loop playsInline preload="none" aria-label={content.home.heroVideoLabel}><source src="/media/home/hero-factory.mp4?v=20261124" type="video/mp4" /></video></div></section>
    <PPFLayerAnimation mobile={isMobile} />
    <section className="statement" id="company"><figure className="company-evidence"><img src="/media/home/so-fine-headquarters.webp" alt={content.home.companyImageAlt} loading="lazy" width="1672" height="941" /></figure><div className="statement-inner container"><div className="factory-panel"><div className="statement-heading"><p className="kicker">{companyProfile.eyebrow}</p><h2 className="reveal headline-reveal">{content.company.titleLead}<br /><em>{content.company.titleEmphasis}</em></h2></div><div className="company-layout"><div className="statement-copy reveal">{companyProfile.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}</div></div></div></div></section>
    <ProductShowcase />
    <section className="technology" id="technology"><div className="wide-heading container"><p className="kicker">{content.technology.kicker}</p><h2 className="reveal headline-reveal">{technologyTitleLead}<br /><em>{technologyTitleEmphasis}</em></h2></div><div className="tech-grid reveal"><div className="tech-intro"><Layers size={32} strokeWidth={1.5} aria-hidden="true" /><span className="tech-intro-copy">{content.technology.introduction}</span></div>{capabilities.map(([number, title, description], index) => { const Icon = [Factory, FlaskConical, Workflow, ScanLine, GraduationCap][index]; return <div className="tech-card" key={number}><Icon size={32} strokeWidth={1.5} aria-hidden="true" /><h3>{title}</h3><p>{description}</p></div>; })}</div></section>
    <section className="contact" id="contact"><div className="contact-inner container"><div className="contact-layout"><div className="contact-information"><p className="kicker">{content.contact.kicker}</p><h2 className="reveal headline-reveal">{contactTitleLead}<br /><em>{contactTitleEmphasis}</em></h2><a className="mail-link" href={'mailto:' + contactDetails.email}>{contactDetails.email} <ArrowUpRight size={20} /></a></div><ContactForm /></div><footer><div className="contact-companies"><div className="contact-company"><b>{contactDetails.factoryName}</b><span>{contactDetails.factoryAddress}</span></div><div className="contact-company"><b>{contactDetails.salesName}</b><span>{contactDetails.salesAddress}</span></div><div className="contact-company contact-methods">{contactDetails.phones.map(phone => <a key={phone} href={'tel:' + phone}>{content.contact.telLabel}: {phone}</a>)}<span>{content.contact.faxLabel}: {contactDetails.fax}</span><a href={'mailto:' + contactDetails.email}>{contactDetails.email}</a></div></div><div className="footer-legal"><a className="icp-filing" href="https://beian.miit.gov.cn/">浙ICP备19002134号-1</a><p className="copyright">© {new Date().getFullYear()} SO-FINE. {content.contact.copyright}</p></div></footer></div></section>
  </main>;
}

function MaterialStory() {
  const { content } = useLanguage();
  const [materialTitleLead, materialTitleEmphasis] = content.home.materialTitle.split('\n');
  return <section className="material-story" aria-labelledby="material-story-title">
    <div className="material-story-head container"><p className="kicker">{content.home.materialKicker}</p><h2 id="material-story-title" className="reveal">{materialTitleLead}<br /><em>{materialTitleEmphasis}</em></h2></div>
    <div className="material-story-grid container">
      <article className="material-tile material-tile-detail reveal"><img src={homeMedia.materialDetail} alt={content.home.materialItems[0].description} width="1440" height="960" loading="lazy" decoding="async" /><span>{content.home.materialItems[0].name}</span></article>
      <article className="material-tile material-tile-signage reveal"><img src={homeMedia.signage} alt={content.home.materialItems[1].description} width="1440" height="960" loading="lazy" decoding="async" /><span>{content.home.materialItems[1].name}</span></article>
      <article className="material-tile material-tile-automotive reveal"><img src={homeMedia.automotive} alt={content.home.materialItems[2].description} width="1440" height="960" loading="lazy" decoding="async" /><span>{content.home.materialItems[2].name}</span></article>
    </div>
  </section>;
}

function ProductShowcase() {
  const { t, content } = useLanguage();
  const categories = useCategories();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [selectedColour, setSelectedColour] = useState(DEFAULT_CLASSIC_COLOUR);
  const [isShuffling, setIsShuffling] = useState(false);
  const [gestureHintDismissed, setGestureHintDismissed] = useState(false);
  const selectedCategory = categories[selectedIndex];
  const isClassicColours = selectedCategory.slug === 'super-chrome-film' && brochureSeries['super-chrome-film'].series.some(([name]) => name === 'Super Chrome Film classic colours');
  const selectedMedia = familyMedia[selectedCategory.slug];
  const previousIndex = (selectedIndex - 1 + categories.length) % categories.length;
  const nextIndex = (selectedIndex + 1) % categories.length;
  const previousCategory = categories[previousIndex];
  const nextCategory = categories[nextIndex];
  const touchMoved = useRef(false);
  const shuffleTimer = useRef(null);
  const activeCardRef = useRef(null);
  const carouselRef = useRef(null);
  const selectedIndexRef = useRef(0);
  const wheelGesture = useRef(createWheelGesture());
  useEffect(() => {
    // Keep the listeners on a stable ancestor when the active card changes tag.
    const wheelTarget = carouselRef.current;
    if (!wheelTarget) return undefined;
    let touch = null;
    const applyGesture = (event, action) => {
      if (action.type === 'release') return;
      if (event.cancelable) event.preventDefault();
      if (action.type !== 'select') return;
      selectIndex(action.index);
      setGestureHintDismissed(true);
    };
    const handleWheel = event => {
      // Preserve browser pinch-to-zoom.
      if (event.ctrlKey || !activeCardRef.current?.contains(event.target)) return;
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? window.innerHeight : 1;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      const action = wheelGesture.current({ index: selectedIndexRef.current, count: categories.length, deltaY: delta * unit, time: performance.now() });
      applyGesture(event, action);
    };
    const handleTouchStart = event => {
      touchMoved.current = false;
      // The 3D preview owns its drag gesture; controls remain independently usable.
      if (event.touches.length !== 1 || event.target.closest('.cybertruck-viewer, button, input, select, textarea')) { touch = null; return; }
      touch = { x: event.touches[0].clientX, y: event.touches[0].clientY, gesture: createTouchGesture() };
    };
    const handleTouchMove = event => {
      if (!touch || event.touches.length !== 1) { touch = null; return; }
      const deltaX = event.touches[0].clientX - touch.x;
      const deltaY = event.touches[0].clientY - touch.y;
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) > 8) touchMoved.current = true;
      // On mobile a vertical gesture belongs to the page for this contact.
      if (wheelTarget.closest('.is-mobile')) {
        if (Math.abs(deltaY) > 8 && Math.abs(deltaY) >= Math.abs(deltaX)) {
          touch = null;
          return;
        }
        if (Math.abs(deltaX) < 48) return;
      }
      const action = touch.gesture({ index: selectedIndexRef.current, count: categories.length, deltaX, deltaY });
      applyGesture(event, action);
    };
    const handleTouchEnd = () => { touch = null; };
    wheelTarget.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    wheelTarget.addEventListener('touchstart', handleTouchStart, { passive: true });
    wheelTarget.addEventListener('touchmove', handleTouchMove, { passive: false, capture: true });
    wheelTarget.addEventListener('touchend', handleTouchEnd);
    wheelTarget.addEventListener('touchcancel', handleTouchEnd);
    return () => {
      wheelTarget.removeEventListener('wheel', handleWheel, true);
      wheelTarget.removeEventListener('touchstart', handleTouchStart);
      wheelTarget.removeEventListener('touchmove', handleTouchMove, true);
      wheelTarget.removeEventListener('touchend', handleTouchEnd);
      wheelTarget.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [categories.length]);
  useEffect(() => () => window.clearTimeout(shuffleTimer.current), []);
  const selectIndex = nextIndex => {
    if (nextIndex === selectedIndexRef.current) return;
    window.clearTimeout(shuffleTimer.current);
    setIsShuffling(true);
    selectedIndexRef.current = nextIndex;
    setSelectedIndex(nextIndex);
    shuffleTimer.current = window.setTimeout(() => {
      setIsShuffling(false);
    }, 650);
  };
  const selectOffset = offset => selectIndex((selectedIndexRef.current + offset + categories.length) % categories.length);
  const handleKeyDown = event => {
    if (event.target.closest('input, select, textarea, .cybertruck-viewer')) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectOffset(-1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectOffset(1);
    }
  };
  const handleActiveClick = event => {
    if (touchMoved.current) {
      event.preventDefault();
      touchMoved.current = false;
    }
  };

  const activeCard = <div className={'stack-card-content' + (isClassicColours ? ' stack-card-content-interactive' : '')} key={selectedCategory.slug}>
    {isClassicColours ? <CybertruckViewer colour={selectedColour} /> : <img src={selectedMedia.preview} alt={content.mediaAlts[selectedCategory.slug]} width="1200" height="800" loading="eager" decoding="async" />}
    <div className="stack-card-copy"><strong>{selectedCategory.name.split(' ').slice(0, -1).join(' ')} <em>{selectedCategory.name.split(' ').at(-1)}</em></strong><small>{selectedCategory.description}</small>{isClassicColours && <div className="cybertruck-swatches" aria-label={content.cybertruck.colourChoicesLabel}>{classicColours.map(colour => <button key={colour.id} type="button" className={selectedColour === colour.hex ? 'is-selected' : ''} aria-pressed={selectedColour === colour.hex} aria-label={content.specValues[colour.name] || colour.name} title={content.specValues[colour.name] || colour.name} style={{ '--swatch': colour.hex }} onClick={() => setSelectedColour(colour.hex)} />)}</div>}{isClassicColours ? <a className="stack-cta" href={'#category=' + selectedCategory.slug}>{content.products.exploreProducts} <ArrowUpRight size={20} /></a> : <span className="stack-cta">{content.products.exploreProducts} <ArrowUpRight size={20} /></span>}</div>
  </div>;
  return <section className="showcase category-showcase" id="products"><div className="showcase-head container"><div><h2 className="reveal headline-reveal">{t('choose')}<br /><em>{t('surface')}</em></h2></div><p className="reveal">{t('start')}</p></div><div ref={carouselRef} className={'stack-selector' + (isShuffling ? ' is-shuffling' : '')} tabIndex="0" onKeyDown={handleKeyDown}><button className="stack-card stack-card-prev" type="button" aria-label={`${content.products.selectPrefix} ${previousCategory.name}`} onClick={() => selectOffset(-1)}><img src={familyMedia[previousCategory.slug].preview} alt={content.mediaAlts[previousCategory.slug]} /><span>{previousCategory.name}</span></button>{isClassicColours ? <article ref={activeCardRef} key={selectedCategory.slug} className="stack-card stack-card-active stack-card-interactive">{activeCard}</article> : <a ref={activeCardRef} href={'#category=' + selectedCategory.slug} className="stack-card stack-card-active" key={selectedCategory.slug} onClick={handleActiveClick}>{activeCard}</a>}<button className="stack-card stack-card-next" type="button" aria-label={`${content.products.selectPrefix} ${nextCategory.name}`} onClick={() => selectOffset(1)}><img src={familyMedia[nextCategory.slug].preview} alt={content.mediaAlts[nextCategory.slug]} /><span>{nextCategory.name}</span></button><div className={'product-gesture-hint' + (gestureHintDismissed ? ' is-hidden' : '')} aria-hidden="true"><span className="product-wheel-hint"><i className="product-wheel-icon"><i /></i>{content.products.wheelHint}</span><span className="product-swipe-hint"><i className="product-swipe-track"><i /></i>{content.products.swipeHint}</span></div></div><div className="carousel-controls container"><button type="button" aria-label={content.products.previousFamily} onClick={() => selectOffset(-1)}><ArrowLeft size={20} /></button><div className="carousel-dots">{categories.map((category,index) => <button key={category.slug} type="button" aria-label={`${content.products.selectPrefix} ${category.name}`} aria-pressed={index === selectedIndex} onClick={() => selectOffset(index - selectedIndexRef.current)}><span /></button>)}</div><button type="button" aria-label={content.products.nextFamily} onClick={() => selectOffset(1)}><ArrowRight size={20} /></button></div></section>;
}

function ProductTable({ items }) {
  const { content } = useLanguage();
  const columns = overviewColumns(items);
  const numericColumns = numericSpecificationColumns(items, columns);
  return <div className="product-spec-table container reveal" role="region" aria-label={content.products.specs} tabIndex="0"><table>{items.some(item => item.illustrativeColor) && <caption>{content.swatchNotice}</caption>}<thead><tr><th scope="col">{content.products.productCode}</th>{columns.map(column => <th scope="col" className={numericColumns.has(column) ? 'numeric' : undefined} key={column}>{content.specLabels[column]}</th>)}</tr></thead><tbody>{items.map(item => <tr key={item.slug}><th scope="row">{item.model}</th>{columns.map(column => <td className={numericColumns.has(column) ? 'numeric' : undefined} key={column}>{column === 'Color' && item.illustrativeColor && <span className="film-colour-chip" aria-hidden="true" style={{ backgroundColor: item.illustrativeColor }} />}{specificationValue(item, column, content.specValues)}</td>)}</tr>)}</tbody></table></div>;

}

function CategoryPage({ category, series }) {
  const { t, content, lang } = useLanguage();
  const pageRef = useRef(null);
  const isMobile = useIsMobile();
  useRevealMotion(pageRef, [lang, isMobile, category.slug, series]);
  const categories = useCategories();
  const [selectedColour, setSelectedColour] = useState(DEFAULT_CLASSIC_COLOUR);
  const translated = content.categories[category.slug];
  const info = {
    ...category.info,
    ...translated,
    series: brochureSeries[category.slug].series.map(([name], index) => [name, translated.series[index].description])
  };
  const activeSeries = (category.slug === 'translucent-film' && series === 'SF9000 Series' ? 'SF9000 PERFORATED DUAL-COLOR FILM' : series) || (info.series.length === 1 ? info.series[0][0] : '');
  const items = products.filter(product => product.category === category.slug && (!activeSeries || product.group === activeSeries));
  const media = {...familyMedia[category.slug], alt: content.mediaAlts[category.slug]};
  const isClassicColours = activeSeries === 'Super Chrome Film classic colours';
  const isPrintableChrome = activeSeries === 'Printable Super Chrome Film';
  const selectedEnglishColour = classicColours.find(colour => colour.hex === selectedColour)?.name;
  const selectedColourName = selectedEnglishColour ? (content.specValues[selectedEnglishColour] || selectedEnglishColour) : content.cybertruck.customColour;
  const [cybertruckTitleLead, cybertruckTitleEmphasis] = content.cybertruck.title.split('\n');
  return <main ref={pageRef} className="category-page"><Header /><div className="category-page-head container"><div className="category-page-copy"><p className="kicker">{info.eyebrow}</p><h1 className="reveal headline-reveal">{category.slug === 'translucent-film' ? content.categories[category.slug].displayName : category.name}</h1><p className="reveal">{info.intro}</p></div><CategoryMedia key={category.slug} media={media} slug={category.slug} index={categories.findIndex(item => item.slug === category.slug)} count={categories.length} /></div>{category.slug === 'ppf' ? <PPFSeries series={series} /> : <>{category.slug === 'decorative-film' ? <DecorativeApplications /> : <div className="series-grid container">{info.series.map(([name, description], index) => <a href={'#category=' + category.slug + '&series=' + encodeURIComponent(name)} className={'series-card reveal' + (activeSeries === name ? ' series-card-selected' : '')} key={name}><span>{String(index + 1).padStart(2, '0')}</span><h2>{content.categories[category.slug].series[index].name}</h2><p>{description}</p><b className="text-link">{activeSeries === name ? content.products.selected : content.products.viewModels} <ArrowUpRight size={16} /></b></a>)}</div>}{isPrintableChrome && <PrintableWrapConfigurator />}{isClassicColours && <section className="cybertruck-config reveal"><div><p className="kicker">{content.cybertruck.kicker}</p><h2 className="reveal headline-reveal">{cybertruckTitleLead}<br /><em>{cybertruckTitleEmphasis}</em></h2><p>{content.cybertruck.description}</p><label className="cybertruck-picker-label" htmlFor="cybertruck-colour">{content.cybertruck.surfaceColour} <span>{selectedColourName}</span></label><input id="cybertruck-colour" className="cybertruck-color-picker" type="color" value={selectedColour} onChange={event => setSelectedColour(event.target.value.toUpperCase())} /><div className="cybertruck-swatches" aria-label={content.cybertruck.colourChoicesLabel}>{classicColours.map(colour => <button key={colour.id} type="button" className={selectedColour === colour.hex ? 'is-selected' : ''} aria-label={content.specValues[colour.name] || colour.name} title={content.specValues[colour.name] || colour.name} style={{ '--swatch': colour.hex }} onClick={() => setSelectedColour(colour.hex)} />)}</div></div><CybertruckViewer colour={selectedColour} /></section>}{category.slug === 'translucent-film' ? info.series.map(([name], index) => { const groupItems = items.filter(item => item.group === name); const seriesItems = groupItems.slice(0, 1).map(({ color, illustrativeColor, ...item }) => ({ ...item, model: name === 'SF6000 Series' ? 'SF6000 Series' : 'SF9000 Series' })); return seriesItems.length > 0 && <section key={name} className="translucent-series reveal"><h2 className="container reveal headline-reveal">{content.categories[category.slug].series[index].name}</h2><ProductTable items={seriesItems} /></section>; }) : <>{items.length > 0 && <ProductTable items={items} />}</>}</>}<div className="detail-next category-back reveal"><a href="#products">← {t('allFamilies')}</a></div></main>;
}

function App() {
  const { content } = useLanguage();
  useEffect(() => { document.title = content.pageTitle; }, [content]);
  const categories = useCategories();
  const [hash, setHash] = useState(window.location.hash);
  const previousHash = useRef(window.location.hash);
  useEffect(() => {
    const savedScroll = () => Number(sessionStorage.getItem('sofine-home-scroll') || 0);
    const saveHomeScroll = () => sessionStorage.setItem('sofine-home-scroll', String(window.scrollY));
    const applyNavigation = action => window.setTimeout(() => {
      if (action.type === 'preserve') return;
      if (action.type === 'restore' || action.type === 'top') {
        window.scrollTo({ top: action.type === 'restore' ? action.top : 0, behavior: 'auto' });
      } else {
        document.getElementById(action.id)?.scrollIntoView({ behavior: 'auto', block: 'start' });
      }
    }, 0);
    const onHashChange = () => {
      const nextHash = window.location.hash;
      const previous = previousHash.current;
      if (isHomeRoute(previous) && !isHomeRoute(nextHash)) saveHomeScroll();
      setHash(nextHash);
      applyNavigation(decideHashNavigation({ previousHash: previous, nextHash, savedHomeScroll: savedScroll() }));
      previousHash.current = nextHash;
    };
    const onScroll = () => {
      if (isHomeRoute(window.location.hash)) saveHomeScroll();
    };
    applyNavigation(decideHashNavigation({ previousHash: '', nextHash: window.location.hash, savedHomeScroll: savedScroll() }));
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, []);
  const categoryParams = hash.startsWith('#category=') ? new URLSearchParams(hash.slice(1)) : null;
  const categorySlug = categoryParams?.get('category') || '';
  const series = categoryParams?.get('series') || '';
  const category = categories.find(item => item.slug === categorySlug);
  if (hash === '#admin') return <AdminPage />;
  return category ? <CategoryPage category={category} series={series} /> : <Home />;
}

createRoot(document.getElementById('root')).render(<App />);
