/* [Part] */
part = "assembly"; // [print, holders, holder, bridge, cell, bin, slide_in_holders, assembly]
test_fit = false;
test_cap_thickness = 1;
test_base_thickness = 3;
slide_demo_gap = 2;

/* [Demo bin] */
demo_bin_width = 100;
demo_bin_depth = 100;
demo_bin_height = 150;
demo_bin_wall = 2;
demo_bin_floor = 2;
demo_bin_corner_radius = 4;

/* [Load cell] */
// The wire edge of the cell faces -y. Values marked "estimate" are not measured yet.
cell_size = 34;
cell_corner_radius = 10;
cell_rim_thickness = 2.5;
frame_width = 2.5;
wire_frame_width = 7;
slot_width = 3.5;
wire_slot_width = 2; // estimate
tongue_width = 8;
tongue_slot_width = 2; // estimate
tongue_slot_reach = 20; // estimate, wire edge to tip
rivet_line = 13.75;
rivet_pitch = 18.5;
rivet_head_d = 5;
rivet_head_height = 1;
strap_size = [24, 10];
strap_thickness = 2; // estimate
ball_protrusion = 5.3;
ball_d = 6;
ball_clearance = 1.5;
slide_play = 0.1;

/* [Holder] */
screw_mount = false;
screw_plate_size = 55;
holder_wall = 2;
plate_corner_radius = 4;
floor_thickness = test_fit ? test_base_thickness : 1.6;
holder_link_width = 10;
anti_tip_stop_width = 12;
anti_tip_inset = 10;
anti_tip_clearance = 1;
lip_thickness = 0.8;
lip_depth = 1;
window_clearance = 1;
standoff_height = test_fit ? 0 : ball_protrusion + ball_clearance - floor_thickness;

/* [Wire channel] */
channel_width = 6;
channel_bridge = false;
channel_bridge_length = 3;
tunnel_height = 3;
cable_notch_reach = 7; // estimate, how far the sleeve and blob sit under the plate
cable_notch_depth = 1;

/* [Screws] */
head_recess = 0.6;
slide_screw_offset = 21;
slide_screw_hole_d = 3.4;
slide_screw_head_d = 6.5;
slide_countersink_angle = 90;

/* [Bridge] */
module_gap = 10;
cell_facings = [0, 180];
pad_height = 3;
center_clearance = 0.2;
socket_lip_thickness = 1.8;
socket_lip_depth = 1.5;
pad_tongue_clearance = 1;
bridge_plate_thickness = 10;
bridge_corner_radius = 4;

$fn = 96;
eps = 0.01;

play = slide_play;
pocket_size = cell_size + 2 * play;
pocket_radius = cell_corner_radius + play;
lip_bottom = floor_thickness + cell_rim_thickness + play;
plate_height = lip_bottom + lip_thickness;

screw_offset = slide_screw_offset;
screw_hole_d = slide_screw_hole_d;
screw_head_d = slide_screw_head_d;
countersink_angle = slide_countersink_angle;

wire_edge_y = -cell_size / 2;
frame_inner_x = cell_size / 2 - frame_width;
frame_inner_y0 = wire_edge_y + wire_frame_width;
frame_inner_y1 = cell_size / 2 - frame_width;
frame_inner_radius = cell_corner_radius - frame_width;
inner_x = frame_inner_x - slot_width;
inner_y0 = frame_inner_y0 + wire_slot_width;
inner_y1 = frame_inner_y1 - slot_width;
inner_corner_radius = frame_inner_radius - slot_width;
tongue_tip_y = wire_edge_y + tongue_slot_reach;
rivet_y = wire_edge_y + rivet_line;
pad_y0 = tongue_tip_y + pad_tongue_clearance;

plate_size = screw_mount ? screw_plate_size : pocket_size + 2 * holder_wall;
cell_pitch = plate_size + module_gap;
cell_positions = [
    [-cell_pitch / 2, -cell_pitch / 2],
    [cell_pitch / 2, cell_pitch / 2]
];
slide_demo_offset = (plate_size + cell_size) / 2 + slide_demo_gap;
socket_reach = center_clearance + socket_lip_thickness;
bridge_plate_width = max(cell_pitch + plate_size, demo_bin_depth);
bridge_plate_length = max(cell_pitch + plate_size, demo_bin_width);
cell_top_z = standoff_height + floor_thickness + cell_rim_thickness;
holder_height = standoff_height + plate_height;
if (part == "holders") holders();
else if (part == "holder") holder();
else if (part == "bridge") bridge_print();
else if (part == "cell") load_cell();
else if (part == "bin") demo_bin();
else if (part == "slide_in_holders") slide_in_holders();
else if (part == "print") print_plate();
else assembly();

module print_plate() {
    spacing = 5;

    if (test_fit) holder();
    else holders();

    bridge_y = test_fit
        ? -(plate_size + bridge_plate_width) / 2 - spacing
        : -bridge_plate_width - spacing;
    translate([0, bridge_y, 0]) bridge_print();
    translate([bridge_plate_length / 2 + demo_bin_width / 2 + spacing, 0, 0]) demo_bin();
}

module assembly() {
    holders();

    for (i = [0, 1])
        translate([cell_positions[i][0], cell_positions[i][1], standoff_height + floor_thickness])
            rotate(cell_facings[i]) % load_cell();

    translate([0, 0, cell_top_z]) bridge();
    translate([0, 0, cell_top_z + pad_height + bridge_plate_thickness]) demo_bin();
}

module slide_in_holders() {
    holders();

    for (i = [0, 1])
        translate([
            cell_positions[i][0],
            cell_positions[i][1],
            standoff_height + floor_thickness
        ])
            rotate(cell_facings[i])
                translate([0, slide_demo_offset, 0]) load_cell();
}

module holders() {
    for (i = [0, 1])
        translate([cell_positions[i][0], cell_positions[i][1], 0])
            rotate(cell_facings[i]) holder();

    holder_link();
}

module holder_link() {
    difference() {
        linear_extrude(holder_height)
            rounded_square([bridge_plate_length, bridge_plate_width], bridge_corner_radius);
        translate([0, 0, -eps])
            linear_extrude(holder_height + 2 * eps)
                rounded_square([
                    bridge_plate_length - 2 * holder_link_width,
                    bridge_plate_width - 2 * holder_link_width
                ], max(bridge_corner_radius - holder_link_width, 0));

        for (i = [0, 1])
            translate([cell_positions[i][0], cell_positions[i][1], standoff_height + floor_thickness - cable_notch_depth])
                rotate(cell_facings[i])
                    translate([
                        -channel_width / 2,
                        -bridge_plate_width / 2 + abs(cell_positions[i][1]) - eps,
                        0
                    ])
                        cube([
                            channel_width,
                            holder_link_width + 2 * eps,
                            holder_height - standoff_height - floor_thickness + cable_notch_depth + eps
                        ]);
    }

    anti_tip_stops();
}

module anti_tip_stops() {
    stop_top = cell_top_z + pad_height - anti_tip_clearance;
    stop_x = bridge_plate_length / 2 - anti_tip_inset;
    stop_y = bridge_plate_width / 2 - anti_tip_inset;

    for (position = [[-stop_x, stop_y], [stop_x, -stop_y]])
        translate([
            position[0] - anti_tip_stop_width / 2,
            position[1] - anti_tip_stop_width / 2,
            0
        ])
            cube([
                anti_tip_stop_width,
                anti_tip_stop_width,
                stop_top
            ]);
}

module holder() {
    difference() {
        union() {
            translate([0, 0, standoff_height]) holder_plate();
            if (standoff_height > 0) standoff();
        }
        underside_slot();
        cable_notch();
    }
}

module underside_slot() {
    translate([0, 0, -eps])
        linear_extrude(standoff_height + floor_thickness + 2 * eps)
            hull() {
                window_2d();
                translate([0, plate_size]) window_2d();
            }
}

module cable_notch() {
    length = (plate_size - cell_size) / 2 + cable_notch_reach;
    translate([-channel_width / 2, -plate_size / 2 - eps, standoff_height + floor_thickness - cable_notch_depth])
        cube([channel_width, length + eps, cable_notch_depth + eps]);
}

module window_2d() {
    offset(r = window_clearance) {
        inner_part_2d();
        tongue_2d();
        translate([0, rivet_y]) rounded_square(strap_size, 1);
    }
}

module holder_plate() {
    difference() {
        linear_extrude(plate_height) holder_outline_2d();
        window();
        pocket();
        wire_channel();
        if (screw_mount) screw_holes();
    }
}

module standoff() {
    difference() {
        linear_extrude(standoff_height + eps) holder_outline_2d();
        translate([0, 0, -eps]) linear_extrude(standoff_height + 3 * eps) window_2d();
        if (screw_mount)
            for (sx = [-1, 1], sy = [-1, 1])
                translate([sx * screw_offset, sy * screw_offset, -eps])
                    cylinder(d = screw_hole_d, h = standoff_height + 2 * eps);
    }
}

module holder_outline_2d() {
    hull() {
        rounded_square(plate_size, plate_corner_radius);
        translate([-plate_size / 2, 0]) square([plate_size, plate_size / 2]);
    }
}

module rounded_square(size, r) {
    dims = is_num(size) ? [size, size] : size;
    offset(r) square(dims - 2 * [r, r], center = true);
}

module rounded_rect(x0, x1, y0, y1, r) {
    translate([x0, y0]) offset(r) translate([r, r]) square([x1 - x0 - 2 * r, y1 - y0 - 2 * r]);
}

module window() {
    translate([0, 0, -eps]) linear_extrude(floor_thickness + 2 * eps) window_2d();
}

module pocket() {
    translate([0, 0, floor_thickness])
        linear_extrude(lip_bottom - floor_thickness + eps) {
            rounded_square(pocket_size, pocket_radius);
            entry_slot(pocket_size);
        }

    translate([0, 0, lip_bottom])
        linear_extrude(plate_height - lip_bottom + eps) {
            offset(delta = -lip_depth) rounded_square(pocket_size, pocket_radius);
            entry_slot(pocket_size - 2 * lip_depth);
        }
}

module entry_slot(width) {
    translate([-width / 2, 0]) square([width, plate_size / 2 + eps]);
}

module wire_channel() {
    if (channel_bridge) bridged_wire_channel();
    else
        translate([-channel_width / 2, -plate_size / 2 - eps, floor_thickness])
            cube([channel_width, (plate_size - pocket_size) / 2 + 1, plate_height]);
}

module bridged_wire_channel() {
    tunnel_start = plate_size / 2 - channel_bridge_length;
    open_length = tunnel_start - pocket_size / 2 + 1;

    translate([-channel_width / 2, -tunnel_start, floor_thickness])
        cube([channel_width, open_length, plate_height]);

    translate([-channel_width / 2, -plate_size / 2 - eps, -eps])
        cube([channel_width, channel_bridge_length + 2 * eps, tunnel_height + eps]);

    translate([-channel_width / 2, 0, 0])
        rotate([90, 0, 90])
            linear_extrude(channel_width)
                polygon([
                    [-tunnel_start + floor_thickness, floor_thickness + eps],
                    [-tunnel_start - eps, -eps],
                    [-tunnel_start - eps, floor_thickness + eps]
                ]);
}

module screw_holes() {
    for (sx = [-1, 1], sy = [-1, 1])
        translate([sx * screw_offset, sy * screw_offset, 0]) countersunk_hole();
}

module countersunk_hole() {
    cone_height = (screw_head_d - screw_hole_d) / 2 / tan(countersink_angle / 2);
    cone_top = plate_height - head_recess;

    translate([0, 0, -eps]) cylinder(d = screw_hole_d, h = plate_height + 2 * eps);
    translate([0, 0, cone_top - cone_height])
        cylinder(d1 = screw_hole_d, d2 = screw_head_d, h = cone_height);
    translate([0, 0, cone_top - eps]) cylinder(d = screw_head_d, h = head_recess + 2 * eps);
}

module bridge_print() {
    if (test_fit)
        translate([0, 0, test_cap_thickness + eps])
            rotate([180, 0, 0]) socket(test_cap_thickness);
    else
        translate([0, 0, pad_height + bridge_plate_thickness])
            rotate([180, 0, 0]) bridge();
}

module bridge() {
    for (i = [0, 1])
        translate([cell_positions[i][0], cell_positions[i][1], 0])
            rotate(cell_facings[i]) socket();

    translate([0, 0, pad_height])
        linear_extrude(bridge_plate_thickness)
            rounded_square([bridge_plate_length, bridge_plate_width], bridge_corner_radius);
}

module socket(height = pad_height) {
    linear_extrude(height + eps) {
        pad_2d();
        intersection() {
            offset(r = socket_reach) inner_part_2d();
            pad_region_2d();
        }
    }

    translate([0, 0, -socket_lip_depth])
        linear_extrude(socket_lip_depth + eps) socket_lip_2d();
}

module pad_2d() {
    intersection() {
        inner_part_2d();
        pad_region_2d();
    }
}

module socket_lip_2d() {
    intersection() {
        difference() {
            offset(r = socket_reach) inner_part_2d();
            offset(r = center_clearance) inner_part_2d();
        }
        pad_region_2d();
    }
}

// Keeps the pad and its lip in the solid band between the tongue slot tips and the far
// edge, clear of the tongue, the tongue slots and the rivet heads.
module pad_region_2d() {
    translate([-cell_size / 2, pad_y0]) square([cell_size, cell_size]);
}

module inner_part_2d() {
    rounded_rect(-inner_x, inner_x, inner_y0, inner_y1, inner_corner_radius);
}

module frame_inner_2d() {
    rounded_rect(-frame_inner_x, frame_inner_x, frame_inner_y0, frame_inner_y1, frame_inner_radius);
}

module tongue_2d() {
    translate([-tongue_width / 2, frame_inner_y0]) square([tongue_width, tongue_tip_y - frame_inner_y0]);
}

module tongue_slot_2d() {
    r = tongue_slot_width / 2;
    hull() {
        translate([tongue_width / 2, frame_inner_y0]) square([tongue_slot_width, eps]);
        translate([tongue_width / 2 + r, tongue_tip_y - r]) circle(r);
    }
}

module cell_slot_2d() {
    difference() {
        union() {
            difference() {
                frame_inner_2d();
                inner_part_2d();
            }
            tongue_slot_2d();
            mirror([1, 0]) tongue_slot_2d();
        }
        translate([-tongue_width / 2, frame_inner_y0 - eps])
            square([tongue_width, inner_y0 - frame_inner_y0 + 2 * eps]);
    }
}

module load_cell() {
    color("silver") {
        difference() {
            linear_extrude(cell_rim_thickness) rounded_square(cell_size, cell_corner_radius);
            translate([0, 0, -eps]) linear_extrude(cell_rim_thickness + 2 * eps) cell_slot_2d();
        }

        for (sx = [-1, 1])
            translate([sx * rivet_pitch / 2, rivet_y, cell_rim_thickness - eps])
                cylinder(d = rivet_head_d, h = rivet_head_height + eps);

        translate([0, rivet_y, -strap_thickness])
            linear_extrude(strap_thickness + eps) rounded_square(strap_size, 1);

        translate([0, rivet_y, -ball_protrusion + ball_d / 2]) {
            cylinder(d = ball_d, h = ball_protrusion - ball_d / 2 - strap_thickness + eps);
            sphere(d = ball_d);
        }
    }
}

module demo_bin() {
    inner_corner_radius = max(demo_bin_corner_radius - demo_bin_wall, 0);

    color([0.25, 0.3, 0.35, 0.7])
        difference() {
            linear_extrude(demo_bin_height)
                rounded_square([demo_bin_width, demo_bin_depth], demo_bin_corner_radius);
            translate([0, 0, demo_bin_floor])
                linear_extrude(demo_bin_height - demo_bin_floor + eps)
                    rounded_square([
                        demo_bin_width - 2 * demo_bin_wall,
                        demo_bin_depth - 2 * demo_bin_wall
                    ], inner_corner_radius);
        }
}
