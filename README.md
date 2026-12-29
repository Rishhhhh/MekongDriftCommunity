# MekongDrift　/　Bến sông

**[Play now](https://starkfiber.my/mekongdrift)　·　[River Passport](https://starkfiber.my/mekongdrift/world)　·　[Contribute](CONTRIBUTING.md)　·　[Find a first task](https://github.com/starkfiber/MekongDriftCommunity/issues)**

## Community alpha　•　Cùng xây thế giới sông nước

**[Adopt one of 24 routes](RIVERS.md)**　·　**[Share your boat](https://github.com/starkfiber/MekongDriftCommunity/issues/new?title=%5BBoat%5D%20&body=Design%20name%2C%20original%20boat%20JSON%2C%20test%20ride%20and%20credits%3A)**　·　**[Meet the crew](https://github.com/starkfiber/MekongDriftCommunity/discussions)**

Choose a stretch you know. A ferry landing, a better place name or a bend that feels wrong is enough for a first contribution. Follow the route links to play online. Use the local checkout below for the new boatyard and moderation tools.

![A shared ride across the river border](media/border.jpg)

**Bạn biết một khúc sông mà chúng tôi chưa vẽ đúng?** Hãy kể về bến phà, hàng quán hay khúc cua ấy. Cho biết bạn đi xuôi hay ngược dòng và nhìn thấy gì ở mỗi bên bờ. Chúng tôi nhận góp ý bằng tiếng Việt và tiếng Anh.

Start on the Hậu at Cần Thơ. Take a tight line through the flags or drop anchor, fish and trade. Invite a second boat and try to stay within 45 metres for a 250-metre run together. The weather clock follows your crew across crossings.

| Việt Nam → Cambodia | Laos → Thailand |
|---|---|
| Start with a ferry landing on the Hậu. Follow the Bassac towards Phnom Penh. | Find the islands, take a transfer around the falls and explore the Mun. |
| ![Houseboat cabin](media/cabin1280.jpg) | ![On the Mun](media/thailand.jpg) |

### Your first crossing

Use Node.js 24 and a WebGL browser. Clone, start and open [the map](http://127.0.0.1:8680/world).

```sh
git clone https://github.com/starkfiber/MekongDriftCommunity.git
cd MekongDriftCommunity
git switch --detach v0.1.0-alpha.1
node server.mjs
```

Choose a stop, select **Free roam**, then **Cast off**. To try co-op, open the same stop and direction in two browser profiles. Drop anchor on each boat and share the crew code between them. Local saves belong to each profile.

## Chạy trên máy · Play locally

For the optional moderation demo, stop the regular server and run `node server.mjs --review` from this directory. No npm install, SFE account, production server or build step is required. The source modules run directly. The optional review console is for a single trusted local operator only.

| Local page | What to try |
|---|---|
| [Bến sông](http://127.0.0.1:8680/) | Choose EN to change language. Start a race or watch the 15-second prerecorded clip. |
| [Vào đua](http://127.0.0.1:8680/mekongdrift) | Try Drift school. Steer with A/D or hold a side. Release after the flags. |
| [Xem trực tiếp](http://127.0.0.1:8680/mekongdrift#watch) | Open two tabs on the same machine and pick the same course. Choose Online and Find race in each. Once racing, watch from a third tab. Switch pilots or angles. |
| [Tuyến sông](http://127.0.0.1:8680/#river) | Pick a section, then a starting pier. River bends are compressed and scenery is imagined. |
| [Tự vẽ dòng sông](http://127.0.0.1:8680/#builder) | Open the editor, choose terrain, tap 3–36 points, save the file and ride it. Try a new river without changing the regular save. |
| [Xưởng sơn](http://127.0.0.1:8680/studio/) | Choose Swift, Dart or Barge. Adjust bow height, rails and three colours. Save the JSON file and try it solo. Submit original work for review. |
| [Duyệt bài](http://127.0.0.1:8681/) | Refresh, review a submission, optionally reply, then approve or close. Reload the player hub to see the gallery. |
| [Góp sức](http://127.0.0.1:8680/#help) | Submit a river detail or support request. Refresh My submissions in the same browser for replies. |

**Thử thách đầu tiên** · Vẽ một đoạn sông, chạy thử hai chiều rồi gửi tệp JSON cho bạn cùng thử. Nếu góp ý về một địa danh thật, ghi rõ tên tuyến, hai mốc gần nhất và hướng nhìn từ thuyền. Đừng gửi thông tin cá nhân.

## Launch a custom boat · Xưởng thuyền

Open [Boatyard](http://127.0.0.1:8680/studio/) with your local server running. Rotate the model, choose a silhouette and lift the bow. **Save boat** exports a small JSON design. **Open boat** restores it. **Try solo** applies the look without changing handling. To contribute, paste the file contents into a Boat issue with a screenshot. The local gallery stays on your machine.

SFE runs the official championship, verified standings, store and monetization decisions. This alpha offers local competition and design tools only. No payment, marketplace listing, official result or exclusive river rights come with a contribution. Independent forks may operate their own services under the applicable licences.

## Developer map

- hub/ contains the bilingual page, route editor and receipt inbox. engine/vietnam.js contains the original map records. engine/sketch.js validates temporary sketches. engine/tour.js turns points into a playable route. See tests/community.mjs for both directions.
- engine/course.js simulates movement. engine/rooms.mjs runs local races and spectator views in memory. Restarting loses room state and local boards. This checkout does not connect to official accounts, services, payment providers or inventory.
- studio/paint.mjs accepts legacy colours and bounded version 2 designs. The studio hands a design to the game for a local preview. Online opponents see stock presets. No uploads of images, executable content, paid listings or asset ownership claims.
- queue.mjs stores review records in .local/review.json outside Git. Use REVIEW_DIR to redirect. One process per directory. No more than 500 submissions. Browser storage remembers the last 30 receipts. Clearing storage loses the inbox lookup. The review port has no authentication. Anyone on this machine can open it while enabled. Never expose or forward either port. Use fictional test data only.
- The included clip is a local game capture. Live spectating uses race snapshots rendered by the viewer. There is no external video broadcast.

## Checks

Run `sh check.sh` for the offline checks. The voyage and river-stop simulator scripts are separate long-running local servers. For the optional browser walkthrough use `node tests/play.cjs` with Playwright and Chrome already available. It launches isolated test listeners on 8684 and 8685. Set EVIDENCE to a fresh directory to retain captures. Use disposable browser profiles.

## Make one bend better

Pick a [river detail](https://github.com/starkfiber/MekongDriftCommunity/issues/new?template=river.md), record a [playtest](https://github.com/starkfiber/MekongDriftCommunity/issues/new?template=playtest.md) or bring a small patch against main. A useful first contribution can be one corrected label and a screenshot. For a new section, start in engine/upstream.js, check the handoff in engine/delta.js and ride both ways.

**[MPL 2.0](LICENSE)** · [Credits, map data and brand](NOTICE.md) · [Security](SECURITY.md)
