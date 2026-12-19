// A file retains its own URL and cleanup, even when a new preview replaces it.
export class BlobPreview {
	readonly url: string;

	constructor(blob: Blob) {
		this.url = URL.createObjectURL(blob);
	}

	release = () => URL.revokeObjectURL(this.url);
}
