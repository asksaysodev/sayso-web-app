import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CircleHelp } from 'lucide-react';
import clsx from 'clsx';

import logoHorizontal from '/assets/logo-pos-horizontal.png';
import './styles/authLayout.css';

const SUPPORT_EMAIL = 'support@asksayso.com';

export interface AuthLayoutHeaderLink {
    /** Muted copy before the link, e.g. "Don't have an account?" */
    prompt: string;
    /** Link label, e.g. "Sign up" */
    label: string;
    /** In-app route the link navigates to */
    to: string;
}

interface Props {
    children: ReactNode;
    /** Large view title rendered above the content column (Figma: 40px DM Sans). */
    title?: ReactNode;
    /** Line right under the title, e.g. the pricing page's Team / Individual link. Needs `title`. */
    subtitle?: ReactNode;
    /** Prompt + link shown on the right side of the top bar. */
    headerLink?: AuthLayoutHeaderLink;
    /** Left rail next to the content, e.g. the sign-up progress indicator (SAYSO-523). */
    aside?: ReactNode;
    /** Custom node on the right of the top bar. Takes precedence over `headerLink`. */
    headerAction?: ReactNode;
    /** Widens the content column (912px on large screens) for views with side-by-side cards. */
    wide?: boolean;
    /** Mobile only (≤767px): rendered on the top bar's bottom edge and replaces `aside`,
        e.g. <SignupProgress variant="bar" />. Ignored on larger screens. */
    topBarProgress?: ReactNode;
    /** Animates the title + content (not the top bar or progress): `exit` fades and shrinks
        them away before a step change, `enter` brings the next step in the opposite way. */
    transition?: 'enter' | 'exit';
}

/**
 * Shared shell for every login and sign-up view: top bar, the single sign-up
 * background glow, the top spacing above the title and the support footer.
 */
export default function AuthLayout({ children, title, subtitle, headerLink, aside, headerAction, wide, topBarProgress, transition }: Props) {
    return (
        <div
            className={clsx(
                'authLayout',
                wide && 'authLayout--wide',
                aside && 'authLayout--hasAside',
                topBarProgress && 'authLayout--hasTopBarProgress',
                transition && `authLayout--${transition}`,
            )}
        >
            <div className="authLayoutGlow" aria-hidden="true" />

            <header className="authLayoutTopBar">
                <Link to="/" className="authLayoutLogo" aria-label="Sayso home">
                    <img src={logoHorizontal} alt="Sayso" />
                </Link>
                {headerAction ? (
                    <div className="authLayoutHeaderAction">{headerAction}</div>
                ) : headerLink && (
                    <div className="authLayoutHeaderLink">
                        <span>{headerLink.prompt}</span>
                        <Link to={headerLink.to} className="authLayoutTextLink">
                            {headerLink.label}
                        </Link>
                    </div>
                )}
                {topBarProgress && <div className="authLayoutTopBarProgress">{topBarProgress}</div>}
            </header>

            <main className="authLayoutMain">
                {title && (subtitle ? (
                    <div className="authLayoutTitle">
                        <h1 className="authLayoutTitleText">{title}</h1>
                        <div className="authLayoutSubtitle">{subtitle}</div>
                    </div>
                ) : (
                    <h1 className="authLayoutTitle">{title}</h1>
                ))}
                {aside && <aside className="authLayoutAside">{aside}</aside>}
                <div className="authLayoutContent">{children}</div>
            </main>

            <footer className="authLayoutFooter">
                <span>Need help?</span>
                <a href={`mailto:${SUPPORT_EMAIL}`} className="authLayoutTextLink authLayoutTextLink--muted">
                    Contact Support
                    <CircleHelp size={20} strokeWidth={1.75} aria-hidden="true" />
                </a>
            </footer>
        </div>
    );
}
