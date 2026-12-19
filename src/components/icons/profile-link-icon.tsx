import { IconBehance } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBehance";
import { IconBluesky } from "@central-icons-react/round-filled-radius-3-stroke-2/IconBluesky";
import { IconDiscord } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDiscord";
import { IconDribbble } from "@central-icons-react/round-filled-radius-3-stroke-2/IconDribbble";
import { IconFacebook } from "@central-icons-react/round-filled-radius-3-stroke-2/IconFacebook";
import { IconGithub } from "@central-icons-react/round-filled-radius-3-stroke-2/IconGithub";
import { IconInstagram } from "@central-icons-react/round-filled-radius-3-stroke-2/IconInstagram";
import { IconLinkedin } from "@central-icons-react/round-filled-radius-3-stroke-2/IconLinkedin";
import { IconLinktree } from "@central-icons-react/round-filled-radius-3-stroke-2/IconLinktree";
import { IconMastodon } from "@central-icons-react/round-filled-radius-3-stroke-2/IconMastodon";
import { IconPatreon } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPatreon";
import { IconPinterest } from "@central-icons-react/round-filled-radius-3-stroke-2/IconPinterest";
import { IconReddit } from "@central-icons-react/round-filled-radius-3-stroke-2/IconReddit";
import { IconSnapchat } from "@central-icons-react/round-filled-radius-3-stroke-2/IconSnapchat";
import { IconTelegram } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTelegram";
import { IconThreads } from "@central-icons-react/round-filled-radius-3-stroke-2/IconThreads";
import { IconTiktok } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTiktok";
import { IconTumblr } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTumblr";
import { IconTwitch } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTwitch";
import { IconTwitter } from "@central-icons-react/round-filled-radius-3-stroke-2/IconTwitter";
import { IconVkontakte } from "@central-icons-react/round-filled-radius-3-stroke-2/IconVkontakte";
import { IconX } from "@central-icons-react/round-filled-radius-3-stroke-2/IconX";
import { IconYoutube } from "@central-icons-react/round-filled-radius-3-stroke-2/IconYoutube";
import { getPaymentProviderIcon } from "./payment-provider-icon";

function IconKofi({ className }: { className?: string }) {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
			<path
				fill="currentColor"
				fillRule="evenodd"
				d="M2 4h15a6.5 6.5 0 0 1 0 13h-.5A4.5 4.5 0 0 1 12 20H6a4.5 4.5 0 0 1-4.5-4.5L1 5a1 1 0 0 1 1-1Zm15 3v7a3.5 3.5 0 0 0 0-7ZM9 9C6 5.7 2.9 9.7 5.8 12.6L9 15.7l3.2-3.1C15.1 9.7 12 5.7 9 9Z"
			/>
		</svg>
	);
}

// Choose the mark from the destination, never from a user-supplied label.
const socialIcons = {
	"behance.net": IconBehance,
	"bsky.app": IconBluesky,
	"bsky.social": IconBluesky,
	"discord.com": IconDiscord,
	"discord.gg": IconDiscord,
	"discordapp.com": IconDiscord,
	"dribbble.com": IconDribbble,
	"facebook.com": IconFacebook,
	"github.com": IconGithub,
	"instagram.com": IconInstagram,
	"ko-fi.com": IconKofi,
	"linkedin.com": IconLinkedin,
	"linktr.ee": IconLinktree,
	"mastodon.social": IconMastodon,
	"patreon.com": IconPatreon,
	"pinterest.com": IconPinterest,
	"reddit.com": IconReddit,
	"snapchat.com": IconSnapchat,
	"t.me": IconTelegram,
	"telegram.me": IconTelegram,
	"telegram.org": IconTelegram,
	"threads.com": IconThreads,
	"threads.net": IconThreads,
	"tiktok.com": IconTiktok,
	"tumblr.com": IconTumblr,
	"twitch.tv": IconTwitch,
	"twitter.com": IconTwitter,
	"mobile.twitter.com": IconTwitter,
	"vk.com": IconVkontakte,
	"vk.ru": IconVkontakte,
	"x.com": IconX,
	"youtu.be": IconYoutube,
	"youtube.com": IconYoutube,
};

export function getProfileLinkIcon(hostname: string) {
	const host = hostname.replace(/^www\./, "").replace(/\.$/, "");
	return Object.hasOwn(socialIcons, host)
		? socialIcons[host as keyof typeof socialIcons]
		: getPaymentProviderIcon(host);
}
