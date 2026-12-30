//! cargo run --features hands --example hand_table > ../src/engine/ana/hand-table.json
#[cfg(not(feature = "hands"))]
fn main() {
    panic!("enable --features hands");
}

#[cfg(feature = "hands")]
fn main() {
    use rummage::d3::{
        body::{GIRDLE,SCAPULA},
        hand::{Course,HANDS},
        math::{add,mv},
        people::{person, CAST},
    };
    let m = person(&CAST[0]);
    let sides = HANDS
        .iter()
        .map(|h| {
            let joints = h
                .all()
                .iter()
                .map(|&j| {
                    let a = &m.hinges[j];
                    format!(
                        r#"[{}, "{}", {}, {}, {}, {}]"#,
                        j, a.name, a.body, a.axis, a.sign, a.skew
                    )
                })
                .collect::<Vec<_>>();
            let links = h
                .segments()
                .iter()
                .map(|&b| {
                    let link = &m.links[b];
                    // The old three right digit carriers turn at the same origin.
                    let extra = if (5..=7).contains(&link.parent) {
                        m.links[link.parent].m
                    } else {
                        0.
                    };
                    format!("[{}, {:.7}]", b, link.m + extra)
                })
                .collect::<Vec<_>>();
            let arch = h.cup.iter().enumerate().map(|(k, &j)| {
                let hinge = &m.hinges[j];
                let b = &m.links[hinge.body];
                format!(r#"{{"axis":{},"name":"{}","link":{},"child":{},"origin":{:?},"skew":{},"limit":{:?},"mass":{}}}"#,
                    j, hinge.name, hinge.body, h.prox[k+2], b.at, hinge.skew, m.pairs[j].lim, b.m)
            }).collect::<Vec<_>>();
            let radius = &m.links[h.fore];
            let forearm = radius.m + m.links[radius.parent].m;
            format!(
                r#"{{"carpus":{{"link":{},"mass":{},"axis":{},"limit":{:?}}},"arch":[{}],"forearm":{:.7},"links":[{}],"joints":[{}]}}"#,
                h.carpus, m.links[h.carpus].m, h.midcarpal, m.pairs[h.midcarpal].lim,
                arch.join(","),
                forearm,
                links.join(","),
                joints.join(",\n")
            )
        })
        .collect::<Vec<_>>();
    let pulls = m
        .tendons
        .iter()
        .filter(|t| t.hand == 0 && t.digit != 6)
        .map(|t| {
            let ids = t
                .path
                .iter()
                .map(|p| HANDS[0].all().into_iter().chain(HANDS[0].cup).position(|j| j == p.0).unwrap())
                .collect::<Vec<_>>();
            // Keep real straight spans attached to the same two links
            // in the distance fields. Insertion is local to the child.
            let span = t.span.as_ref().map(|s| {
                let b = m.hinges[t.path[0].0].body;
                let link = &m.links[b];
                if let Course::Saddle(ref base) = s.course {
                    let child = base.hinges[1].body;
                    let rest = add(base.pivot,mv(&base.tilt,s.insertion));
                    return format!(r#",{{"parent":{},"child":{},"origin":{:?},"insertion":{:?},"rest":{:?}}}"#,
                        link.parent, child, s.origin, s.insertion, rest);
                }
                format!(r#",{{"parent":{},"child":{},"origin":{:?},"insertion":{:?}}}"#,
                    link.parent, b, s.origin, s.insertion)
            }).unwrap_or_default();
            format!(r#"["{}", {:.6}, {:?}{}]"#, t.name, t.peak * m.dim.mass, ids, span)
        })
        .collect::<Vec<_>>();
    let j = rummage::d3::body::NECK_SIDE;
    let h = &m.hinges[j];
    let neck = format!(r#"["{}", {}, {}, {}, {:?}]"#, h.name, h.body, h.axis, h.sign, m.pairs[j].lim);
    println!(
        r#"{{"neckSide":{},"girdleMass":{},"bladeMass":{},"sides":[{}],"pulls":[{}]}}"#,
        neck,
        m.links[GIRDLE].m, m.links[SCAPULA].m,
        sides.join(",\n"),
        pulls.join(",\n")
    );
}
