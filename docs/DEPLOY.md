# Publish CityAtlas on GitHub Pages

GitHub Pages supports public repositories on GitHub Free. This project builds entirely from local files. There is no payment setup, map token, backend or database. The source, public geographic datasets and deployment workflow will be public. Browser saves are never part of Git.

## First release

1. Open [GitHub's new repository page](https://github.com/new). Create a **public**, empty repository named **cityatlas**. Leave README, license and .gitignore unchecked.
2. In Terminal, use the commands below. Replace YOUR-USERNAME with your GitHub username. These commands assume the included local Git commit and the repository name above. Sign into GitHub if prompted.

```sh
cd "$HOME/Desktop/Geo Game"
git remote add origin https://github.com/YOUR-USERNAME/cityatlas.git
git push -u origin HEAD:main
```

3. In that repository open **Settings → Pages**. For **Build and deployment → Source**, select **GitHub Actions**. If the first run finished before Pages was enabled, use **Actions → Test and deploy CityAtlas → Run workflow** on main.
4. Open the URL listed in the successful publish job. It normally looks like `https://YOUR-USERNAME.github.io/cityatlas/`. Start the game on that URL before sharing challenges. Localhost URLs cannot be opened on other devices.

For later releases, commit only intended changes and push the reviewed branch to main with `git push origin HEAD:main`. The checked-in workflow runs the game tests and a browser suite before publishing only dist/. The workflow uses GitHub's built-in token. No personal token belongs in source files. Relative assets and URL fragments support a different repository name without a code change.

## First public check

Open the public URL in a private window, complete a city, refresh and continue. Use **Share challenge** and check it on another device. In Safari on iPhone choose **Share → Add to Home Screen**. Load the app once online and let the service worker finish installing before testing offline. Use **Settings → Export** on the local preview, then **Settings → Import** on the public site to move existing progress. JSON restores replace that browser's CityAtlas progress.

GitHub's [official Pages workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) describes the publishing setting and workflow permissions.
