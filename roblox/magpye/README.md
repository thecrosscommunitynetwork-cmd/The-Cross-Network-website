# Magpye

A driving game for Roblox. You are a magpie in a buggy: follow the course, dodge
what is on the road, grab the shinies, beat your high score.

| | Level | Country | What makes it harder |
|---|---|---|---|
| 1 | Feather Park Raceway | Track | Wide tarmac, gentle bends |
| 2 | Nightshine Speedway | Track, at night | Oil slicks, sliding barriers |
| 3 | Muddy Creek Trail | Off-road | Mud, logs, the first jumps |
| 4 | Pine Ridge Scramble | Off-road, mountains | Narrow trail, rolling logs |
| 5 | Mirage Dunes | Desert | Fast sand, cactus gates, tumbleweeds |
| 6 | Red Dust Run | Australian outback | The longest road, and kangaroos |

One star on a level opens the next. Finishing level 1 always earns one.

![The six levels](docs/levels.jpg)

(Previews drawn from the game's own data outside Roblox. Roblox's light and materials
will look different, and your own avatar sits in the car.)

## Play it

1. Install [Roblox Studio](https://create.roblox.com).
2. Open `Magpye.rbxl` and press **Play** (F5).
3. The Output window should say `[Magpye] Server started` and `[Magpye] Client started`.

| | Keyboard | Gamepad | Phone |
|---|---|---|---|
| Steer | A D or arrows | Left stick | `<` `>` |
| Go / brake | W / S | RT / LT | Automatic / BRAKE |
| Drift | Space | A | DRIFT |
| Stuck | R | Y | RESET |

**Scoring.** A coin is 10 points, a big shiny 50. Every 15 coins in a row without a
crash raises your multiplier, up to x4. A crash costs 50 points, your speed and the
streak. Finish under par for a time bonus, and without a scratch for 500 more.

## Put it online

1. In Studio: **File > Publish to Roblox**.
2. **Game Settings > Security > Enable Studio Access to API Services**. Without this
   nothing is saved while testing in Studio. (Studio has its own separate saves, so
   testing never touches real players' scores.)
3. Play it once all the way through, then set it to Public.

## Change it

| To change | Edit |
|---|---|
| A course, its obstacles, jumps, star scores | `src/shared/Config/Levels.luau` |
| How the car feels, what coins are worth | `src/shared/Config/GameConfig.luau` |
| Sounds (**Engine and Music are blank, for you to choose**) | `src/shared/Config/Sounds.luau` |
| Colours, light, scenery | `src/client/World/Look.luau` |
| What an obstacle looks like | `src/client/World/Props.luau` |
| The car | `src/shared/CarBuilder.luau` |

The easy way is to edit those scripts in Studio (they are under ReplicatedStorage and
StarterPlayer). To edit these files instead, install [Rojo](https://rojo.space) and run
`rojo serve`, or rebuild the place with `rojo build -o Magpye.rbxl`.

## Check it

`./check.sh` takes about 15 seconds and needs the tools in `aftman.toml`.

- **Tests**: every course can be finished, never crosses itself, and is harder than the last.
- **Play-through**: a bot plays all six levels through the real client and server
  scripts on a stand-in for Roblox (`lune/Engine.luau`), with keyboard, gamepad and
  touch. It also tries cheating, resetting, leaving, and a broken save store.
- **Types, lint, format.**

`lune run sim` prints how a strong, casual and new player get on with each level. Use it
after changing a course.

### What only Studio can show

The stand-in has no physics, graphics or sound. So look at these on your first play:

- the car's feel, and the camera, at a real frame rate
- how the light and materials look, above all on the night level
- the built-in sounds: a wrong one is silent, not an error
- a second player's car, over a real connection

## How it works

- The rules are plain code in `src/shared/Core`, and the client, the server and the bots
  all run the same ones. The car is steered by those rules, not by physics, so it
  cannot flip or get wedged.
- Your own client moves your car, so it answers at once. The server follows along, checks
  that each coin could have been reached, and keeps its own score. Only that one counts.
- Crashes are reported by the client, so a cheat could hide one. That is worth at most
  a clean run's score; coins and finish times cannot be made up.
- Saves are merged, keeping the better score, so a bad connection never loses progress.
- Each player's own device builds only the level they are on.

## Credits

Built with the working practices in
[roblox-ai-skills](https://github.com/SyphoDev-yt/roblox-ai-skills) by SyphoDev and the
racing guide and brief template in
[Claude-Code-Game-Studios](https://github.com/Donchitos/Claude-Code-Game-Studios) (MIT).
Everything you see is built from plain parts; there are no uploaded models.
