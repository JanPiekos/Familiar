import { Typography } from "@heroui/react";
import { MarkdownDisplay } from "../ui/markdown-display";

export type LegalSection = {
	title: string;
	body?: string[];
	items?: string[];
};

export function LegalSections({ sections }: { sections: LegalSection[] }) {
	return (
		<article className="mt-10">
			<Typography.Prose className="prose max-w-none prose-neutral dark:prose-invert prose-headings:font-heading prose-p:text-muted-foreground">
				{sections.map((section) => (
					<section key={section.title}>
						<Typography.Heading level={3}>{section.title}</Typography.Heading>

						{section.body?.map((paragraph) => (
							<MarkdownDisplay
								key={paragraph}
								className="not-first:mt-6"
								content={paragraph}
							/>
						))}

						{section.items && section.items.length > 0 && (
							<ul>
								{section.items.map((item) => (
									<li key={item}>
										<MarkdownDisplay content={item} />
									</li>
								))}
							</ul>
						)}
					</section>
				))}
			</Typography.Prose>
		</article>
	);
}
