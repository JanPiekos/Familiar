import en from "./en";

const enGB: typeof en = {
	...en,
	meta: {
		...en.meta,
		label: "English (GB)",
		flag: "🇬🇧",
	},
	accessibility: {
		...en.accessibility,
		color_vision: "Colour-vision palette",
		color_help:
			"Adjust interface accents for red–green or blue–yellow colour differences. Artwork keeps its original colours; labels and icons provide additional cues.",
		color_default: "Standard colours",
		underlineLinks_help: "Identify links with an underline as well as colour.",
	},
	seo: {
		...en.seo,
		create: {
			...en.seo.create,
			description:
				"Create a portfolio post or organise your artwork into a portfolio folder.",
		},
	},
	ui: {
		...en.ui,
		empty_portfolio_owner_description:
			"Share your first artwork or organise your portfolio with a folder.",
	},
};

export default enGB;
