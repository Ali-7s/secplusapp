import { LessonBody } from '../../networking.model';
import { exam, h, lab, mcq, p, recap, trap, words } from '../dsl';

export const PHYSICAL: LessonBody = {
  goals: [
    'Match each physical control to the attempt it really stops: bollards, fencing, lighting, cameras, guards, badges and vestibules',
    'Tell infrared, pressure, microwave and ultrasonic sensors apart',
    'Choose a honeypot, honeynet, honeyfile or honeytoken for the intruder you want to catch',
    'Catch an environmental attack on the server room\'s cooling',
  ],
  blocks: [
    recap('From topic 2: a control has a **category** (physical is one) and a **type**, such as preventive, deterrent or detective. From topic 13: one phished PC gives an attacker a way in. From topic 10: an alert with no false positives is worth far more than a noisy one.'),
    words(
      ['Bollard', 'A short, strong post that stops vehicles but lets people walk past'],
      ['Fencing', 'A barrier around the site that keeps people out and slows down anyone who tries'],
      ['Lighting', 'Light around the building, so people and cameras can see at night'],
      ['Video surveillance', 'Cameras, recorded and often watched live, also called closed-circuit television (CCTV)'],
      ['Security guard', 'A person who can check badges, challenge strangers and respond'],
      ['Access badge', 'A card that a reader checks before it unlocks a door'],
      ['Access control vestibule', 'Two doors where the second opens only after the first has closed, so only one person passes at a time'],
      ['Tailgating', 'Following an authorized person through a door without using your own badge'],
      ['Sensors', 'Infrared (body heat), pressure (weight on a floor or mat), microwave (movement, even through thin walls) and ultrasonic (movement, from sound echoes)'],
      ['Honeypot', 'A decoy server that no real user ever touches, so any contact is an attacker'],
      ['Honeynet', 'A network of decoys, to watch how an attacker moves from system to system'],
      ['Honeyfile', 'A tempting decoy file that raises an alert when it is opened'],
      ['Honeytoken', 'A fake credential or record planted to be stolen; using it raises an alert'],
    ),

    h('Secure the site', { objective: '1.2', keep: 'Bollards stop vehicles; a vestibule or guard stops tailgating; badges lock internal doors; a fence keeps people out; a camera needs light; infrared does not. Decoys catch intruders: honeypots for scans, honeyfiles for files, honeytokens for stolen passwords. Environmental sensors catch attacks on cooling.' }),
    p('A small office with a server room. Each control below works on some attempts and does nothing for others.'),
    lab('site'),
    exam('Deception and disruption technology works because **no real user has any reason to touch a decoy**. That makes its alerts almost free of false positives, which is the usual reason an answer picks a honeypot, honeyfile or honeytoken.'),
    trap('A badge reader does not stop **tailgating**: the door opens for the person with the badge, and whoever follows walks in. Only an **access control vestibule** or a **guard** stops it.'),
  ],
  check: [
    mcq('Staff keep holding the door for people who follow them in. Which control BEST stops this?',
      'An access control vestibule', ['Badge readers on the entrance', 'Video surveillance at the door', 'Floodlights over the entrance'],
      'A vestibule lets one person through at a time, so a follower is trapped between the doors. Badges, cameras and lights do not stop someone walking in behind an employee.'),
    mcq('A server room must raise an alarm if anyone moves around inside it at night with the lights off. Which sensor fits BEST?',
      'Infrared', ['Pressure', 'Video camera', 'Microwave'],
      'Infrared sensors detect body heat, which needs no light. A pressure sensor only covers the mat or tile it sits under, and microwave sensors see through thin walls, so movement next door can set them off.'),
    mcq('A security team plants a fake cloud access key in a code repository and alerts on any use of it. What is this?',
      'A honeytoken', ['A honeypot', 'A honeyfile', 'A honeynet'],
      'A honeytoken is fake data, such as a credential, planted to be stolen. A honeypot is a decoy system, a honeyfile a decoy file, and a honeynet a decoy network.'),
    mcq('A shop wants to stop vehicles being driven through its glass front, without blocking customers on foot. Which control is BEST?',
      'Bollards', ['A security guard at the entrance', 'An access control vestibule', 'Fencing along the shop front'],
      'Bollards stop vehicles while people walk between them. A fence would block customers, and a guard or vestibule cannot stop a vehicle.'),
  ],
};
