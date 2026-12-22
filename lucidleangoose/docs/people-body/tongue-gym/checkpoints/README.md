# Learned networks of the tongue gym

These files are the learning. Each practice run overwrites its own files, so the names stay the same.

| File | Content |
|---|---|
| `seed1.pi` | Policy: 112 sense values in, 22 muscle drives out, two layers of 128. About 34,000 numbers. This network moves the mouth |
| `seed1.vf` | Value network. Only practice uses it |
| `seed1.log` | One line for each two minutes of practice, with a test on 192 practice words |

Other seeds use the same names with another number. Continue a run, in `lucidleangoose/tonguegym/`:

    cargo run --release --bin train runs/s1 60 5 ../docs/people-body/tongue-gym/checkpoints/seed1

The networks fit only the body, the senses and the reflexes of the same commit. Record: [tongue-gym.md](../../tongue-gym.md).
