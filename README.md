# BundleStacker

Download every ebook and comic from your Humble Bundle library one by one - without touching Humble Bundle's broken or oversized ZIP bulk downloads.

BundleStacker sequentially triggers individual download buttons on Humble Bundle library pages (`https://www.humblebundle.com/home/library/*`) so Chrome or your favorite download manager extension can cleanly handle each file.

## Load Unpacked in Chrome

1. Open `chrome://extensions` in Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select `d:\code\HBD`.

## Usage

1. Open a Humble Bundle library page (e.g. `https://www.humblebundle.com/home/library/<id>`).
2. Click the **BundleStacker** extension icon.
3. Choose the formats to include (e.g., `PDF`, `CBZ`), optionally expand **Items** to pick a subset, and set the delay between clicks (default `1000 ms`).
4. Click **Queue N Downloads**.
   - Queueing continues in the page even if you close the popup, with a floating status pill in the bottom-right corner and progress on the extension badge.
   - If Chrome prompts *"humblebundle.com wants to download multiple files"*, click **Allow**.
   - **Tip:** For large bundles, pair BundleStacker with a download manager (such as a Chrome download manager extension) to help organize, throttle, and track individual file downloads.

## License

Licensed under the [MIT License](LICENSE) and [Charityware Addendum](CHARITYWARE).

If you find this software useful, and in keeping with the spirit of Humble Bundle, please consider donating via https://buymeacoffee.com/soliloquy and 96% of the proceeds go to the Humble Bundle [charity for that month](https://www.humblebundle.com/charities). The remaining 4% is used to offset operating costs.

## Contact

Questions, feedback, or support? Reach out at [contact@soliloquy.io](mailto:contact@soliloquy.io).