use <load-cell-holder.scad>

/* [Part] */
part = "assembly"; // [print, lid, clip, pin, assembly]
open_angle = 0; // [0:5:110]

/* [Bin] */
bin_width = 100;
bin_depth = 100;
bin_height = 150;
bin_wall = 2;
bin_corner_radius = 4;

/* [Lid] */
lid_thickness = 3;
skirt_thickness = 1.6;
skirt_depth = 4;
skirt_clearance = 0.4;
grip_size = [30, 8];

/* [Clip] */
// The clip slides over the back wall of the already printed bin.
clip_thickness = 2;
clip_leg_depth = 12;
clip_clearance = 0.2;

/* [Hinge] */
hinge_width = 60;
knuckle_count = 5;
knuckle_d = 8;
knuckle_gap = 0.4;
hinge_clearance = 0.4;

/* [Pin] */
pin_d = 3.2;
// The pin is pressed into the clip knuckles and turns freely in the lid knuckles.
pin_press_clearance = 0.1;
pin_turn_clearance = 0.4;
// Flattened underside so the pin prints lying down without supports.
pin_flat = 0.4;
pin_head_d = 6;
pin_head_thickness = 1.5;

/* [Sensor] */
// VL6180X breakout under the lid: sensor in the middle of the board, header row along the
// 20.5 mm edge, which faces the hinge. Sensor and headers both point down into the bin.
// 0 puts the board against the back wall, 1 in the middle of the bin.
sensor_position = 0.45;
pcb_size = [20.5, 18];
pcb_thickness = 1.6;
solder_pin_height = 1.5;
// The outer header pins and the components sit this close to the side edges, so the rails
// only grip the strip outside them.
edge_keepout = 1;
edge_keepout_clearance = 0.2;
// Strip along the back edge taken by the header row and its solder pins.
header_row_depth = 3.5;
header_reach = 17.2;
sensor_chip_height = 1;
solder_pin_clearance = 0.3;
pcb_clearance = 0.15;
holder_wall = 1.6;
detent_d = 1.6;
detent_depth = 0.25;

$fn = 96;
eps = 0.01;

back_y = bin_depth / 2;
wall_inner_y = back_y - bin_wall;
channel_y0 = wall_inner_y - clip_clearance;
channel_y1 = back_y + clip_clearance;
inner_leg_y0 = channel_y0 - clip_thickness;
outer_leg_y1 = channel_y1 + clip_thickness;

lid_bottom = clip_thickness;
lid_top = lid_bottom + lid_thickness;
knuckle_r = knuckle_d / 2;
axis_y = outer_leg_y1 + knuckle_r + hinge_clearance;
axis_z = lid_top - knuckle_r;

knuckle_pitch = hinge_width / knuckle_count;

sensor_y = wall_inner_y * (1 - sensor_position);
pcb_y0 = sensor_y - pcb_size[1] / 2;
pcb_y1 = sensor_y + pcb_size[1] / 2;
pcb_top = lid_bottom - solder_pin_clearance - solder_pin_height;
pcb_bottom = pcb_top - pcb_thickness;
groove_bottom = pcb_bottom - pcb_clearance;
groove_top = pcb_top + pcb_clearance;
holder_bottom = groove_bottom - holder_wall;
header_width = pcb_size[0] - 2 * edge_keepout;
rail_inner_x = pcb_size[0] / 2 + pcb_clearance;
rail_outer_x = rail_inner_x + holder_wall;
ledge_inner_x = pcb_size[0] / 2 - edge_keepout + edge_keepout_clearance;
holder_y0 = pcb_y0 - pcb_clearance - holder_wall;
holder_y1 = pcb_y1 + pcb_clearance + detent_d + 0.5;
lid_outer_offset = skirt_clearance + skirt_thickness;

if (part == "lid") lid();
else if (part == "clip") clip();
else if (part == "pin") pin_print();
else if (part == "print") print_plate();
else assembly();

module print_plate() {
    translate([0, 0, lid_top]) rotate([180, 0, 0]) lid();
    translate([bin_width / 2 + 20, 0, hinge_width / 2])
        rotate([0, 90, 0]) translate([0, -back_y, 0]) clip();
    translate([0, -bin_depth / 2 - grip_size[1] - 15, 0]) pin_print();
}

module assembly() {
    translate([0, 0, -bin_height]) demo_bin();
    clip();
    translate([0, axis_y, axis_z]) rotate([-open_angle, 0, 0]) translate([0, -axis_y, -axis_z]) {
        lid();
        % sensor_board();
    }
    translate([0, axis_y, axis_z]) rotate([0, 90, 0]) pin();
}

function knuckle_x0(i) = -hinge_width / 2 + i * knuckle_pitch;

module lid() {
    difference() {
        union() {
            lid_plate();
            skirt();
            for (i = [1:2:knuckle_count - 1]) lid_knuckle(i);
            sensor_holder();
        }
        pin_hole(pin_turn_clearance);
    }
}

module lid_plate() {
    translate([0, 0, lid_bottom])
        linear_extrude(lid_thickness) {
            intersection() {
                offset(r = lid_outer_offset) bin_outline_2d();
                translate([-bin_width, -bin_depth]) square([2 * bin_width, bin_depth + back_y]);
            }
            translate([0, -bin_depth / 2 - lid_outer_offset]) grip_2d();
        }
}

module grip_2d() {
    r = 3;
    translate([0, -grip_size[1] / 2 + r / 2])
        offset(r) square([grip_size[0] - 2 * r, grip_size[1] + r - 2 * r], center = true);
}

// The back is left open: the clip takes the skirt's place there and carries the lid.
module skirt() {
    difference() {
        union() {
            translate([0, 0, -skirt_depth])
                linear_extrude(skirt_depth + lid_bottom + eps)
                    difference() {
                        offset(r = lid_outer_offset) bin_outline_2d();
                        offset(r = skirt_clearance) bin_outline_2d();
                    }
            linear_extrude(lid_bottom + eps)
                difference() {
                    offset(r = lid_outer_offset) bin_outline_2d();
                    offset(delta = -bin_wall) bin_outline_2d();
                }
        }
        translate([-bin_width, inner_leg_y0 - hinge_clearance, -skirt_depth - eps])
            cube([2 * bin_width, bin_depth, skirt_depth + lid_top]);
    }
}

module lid_knuckle(i) {
    knuckle_segment(i, knuckle_gap)
        hull() {
            translate([0, back_y - eps, lid_bottom]) cube([eps, eps, lid_thickness]);
            translate([0, axis_y, axis_z]) rotate([0, 90, 0]) cylinder(r = knuckle_r, h = eps);
        }
}

module clip() {
    difference() {
        union() {
            clip_channel();
            for (i = [0:2:knuckle_count - 1]) clip_knuckle(i);
        }
        pin_hole(pin_press_clearance);
    }
}

// Between the clip knuckles the bridge stops short of the outer wall face, so the lid
// knuckles can swing down past it.
module clip_channel() {
    rotate([90, 0, 90])
        translate([0, 0, -hinge_width / 2])
            linear_extrude(hinge_width) {
                translate([inner_leg_y0, -clip_leg_depth]) square([clip_thickness, clip_leg_depth + clip_thickness]);
                translate([inner_leg_y0, 0]) square([back_y - hinge_clearance - inner_leg_y0, clip_thickness]);
            }
}

module clip_knuckle(i) {
    knuckle_segment(i, 0) translate([0, channel_y0, 0]) cube([eps, outer_leg_y1 - channel_y0, clip_thickness]);
    knuckle_segment(i, 0)
        hull() {
            translate([0, channel_y1, -clip_leg_depth]) cube([eps, clip_thickness, clip_leg_depth + clip_thickness]);
            translate([0, axis_y, axis_z]) rotate([0, 90, 0]) cylinder(r = knuckle_r, h = eps);
        }
}

// The board slides in from the hinge side, front edge first, until it hits the closed front
// ends of the rails, so the headers on its back edge never pass between the rails. The
// header row spans almost the whole back edge, so the ledge and lip stop in front of it and
// only the side walls continue. A detent at the back of each rail keeps the board in.
module sensor_holder() {
    for (side = [0, 1]) mirror([side, 0, 0]) sensor_rail();
}

module sensor_rail() {
    difference() {
        translate([ledge_inner_x, holder_y0, holder_bottom])
            cube([rail_outer_x - ledge_inner_x, holder_y1 - holder_y0, lid_bottom - holder_bottom + eps]);
        translate([ledge_inner_x - eps, pcb_y0 - pcb_clearance, groove_bottom])
            cube([rail_inner_x - ledge_inner_x + eps, holder_y1 - pcb_y0 + pcb_clearance + eps, groove_top - groove_bottom]);
        translate([ledge_inner_x - eps, pcb_y1 - header_row_depth, holder_bottom - eps])
            cube([rail_inner_x - ledge_inner_x + eps, holder_y1 - pcb_y1 + header_row_depth + eps, lid_bottom - holder_bottom]);
    }
    translate([rail_inner_x + detent_d / 2 - detent_depth, pcb_y1 + pcb_clearance + detent_d / 2, groove_bottom])
        cylinder(d = detent_d, h = groove_top - groove_bottom, $fn = 24);
}

module sensor_board() {
    translate([0, sensor_y, pcb_bottom]) {
        translate([-pcb_size[0] / 2, -pcb_size[1] / 2, 0]) cube([pcb_size[0], pcb_size[1], pcb_thickness]);
        translate([-1.5, -1.5, -sensor_chip_height]) cube([3, 3, sensor_chip_height]);
        translate([-header_width / 2, pcb_size[1] / 2 - 2.6, -header_reach]) cube([header_width, 2.54, header_reach]);
        translate([-header_width / 2, pcb_size[1] / 2 - 2.6, pcb_thickness]) cube([header_width, 2.54, solder_pin_height]);
    }
}

module knuckle_segment(i, gap) {
    x0 = knuckle_x0(i) + gap;
    width = knuckle_pitch - 2 * gap;
    translate([x0, 0, 0]) hull() for (dx = [0, width - eps]) translate([dx, 0, 0]) children();
}

module pin_hole(clearance) {
    translate([-hinge_width / 2 - eps, axis_y, axis_z])
        rotate([0, 90, 0]) cylinder(d = pin_d + clearance, h = hinge_width + 2 * eps);
}

module pin_print() {
    translate([0, 0, pin_d / 2 - pin_flat])
        rotate([0, 90, 0])
            difference() {
                pin();
                translate([pin_d / 2 - pin_flat, -pin_head_d, -hinge_width])
                    cube([pin_head_d, 2 * pin_head_d, 3 * hinge_width]);
            }
}

// Along +z, head first, matching the knuckles from x = -hinge_width / 2 after rotate([0, 90, 0]).
module pin() {
    translate([0, 0, -hinge_width / 2 - pin_head_thickness]) {
        cylinder(d = pin_head_d, h = pin_head_thickness + eps);
        translate([0, 0, pin_head_thickness]) cylinder(d = pin_d, h = hinge_width);
    }
}

module bin_outline_2d() {
    offset(r = bin_corner_radius)
        square([bin_width - 2 * bin_corner_radius, bin_depth - 2 * bin_corner_radius], center = true);
}
