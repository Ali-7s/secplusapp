import { LessonBody } from '../../networking.model';
import { exam, h, lab, mcq, p, pick, recap, trap, words } from '../dsl';

export const WIRELESS: LessonBody = {
  goals: [
    'Read a site survey heat map, and place and tune access points so every desk is covered and the signal stays inside',
    'Give access points that hear each other 2.4 GHz channels that do not overlap',
    'Choose BYOD, COPE or CYOD for a group of staff, and protect Bluetooth, Wi-Fi and cellular connections',
  ],
  blocks: [
    recap('From Networking lesson 9: **WPA3** and **802.1X** decide who may join the Wi-Fi. From topic 12: **MDM** wipes a phone fully or only its work profile. This topic covers where the signal goes and who owns the phone.'),
    words(
      ['Access point', 'The device that turns the wired network into Wi-Fi'],
      ['Site survey', 'Walking a site to measure wireless signal and interference, before and after installing access points'],
      ['Heat map', 'A floor plan coloured by signal strength, made from a site survey'],
      ['Transmit power', 'How loudly an access point sends; more reaches further, including outside the building'],
      ['Channel', 'The slice of the radio band an access point uses; in 2.4 GHz only 1, 6 and 11 do not overlap'],
      ['Co-channel interference', 'Access points that hear each other on the same channel, so they take turns and slow down'],
      ['BYOD', 'Bring your own device: staff use their own phones, with a work profile for company data'],
      ['Corporate-owned, personally enabled (COPE)', 'Company phones that staff may also use personally'],
      ['Choose your own device (CYOD)', 'Staff pick from a list of approved models, which the company buys'],
      ['Bluejacking and bluesnarfing', 'Sending unwanted messages to, or stealing data from, a phone over Bluetooth'],
      ['Subscriber identity module (SIM) swapping', 'Persuading a mobile network to move someone\'s number to a SIM card the attacker holds'],
    ),

    h('Survey the office', { objective: '4.1', keep: 'A site survey measures where the signal really reaches and draws a heat map. Keep access points away from outside walls, turn power down rather than up, and give access points that hear each other channels 1, 6 and 11.' }),
    p('Forty-eight desk squares, a lift core in the middle, and the car park outside the bottom wall.'),
    lab('survey'),
    exam('A **heat map** from a **site survey** answers two questions: where the dead spots are, and how far outside the building the network can be used. Lowering power and moving access points fixes leaks; hiding the network name does not.'),

    h('Phones for the field', { objective: '4.1', keep: 'BYOD: the person owns the phone and only the work profile is the company\'s. COPE: the company owns it and allows personal use. CYOD: the person picks from an approved list and the company owns it. Hide Bluetooth, avoid open Wi-Fi and text-message codes.' }),
    pick('fleet'),
    trap('A **selective wipe** removes only the work profile. On a personal (BYOD) phone, work files saved outside the profile stay behind, which is why groups that handle sensitive files get company-owned phones.'),
  ],
  check: [
    mcq('A site survey shows the office Wi-Fi is usable across the car park outside. What should the network team do FIRST?',
      'Lower the power of the access points near that wall', ['Hide the network name', 'Move every access point to channel 6', 'Add another access point near the car park'],
      'Turning power down, or moving the access point away from the wall, keeps the signal inside. Hiding the name stops nobody, and another access point adds signal.'),
    mcq('Three access points in an open-plan office can all hear each other. Which 2.4 GHz channels should they use?',
      '1, 6 and 11', ['1, 2 and 3', '6, 6 and 6', '1, 3 and 6'],
      'In 2.4 GHz each channel overlaps its neighbours up to four channels away, so only 1, 6 and 11 are clear of one another.'),
    mcq('Staff pick their phone from three approved models, and the company buys and manages it. Which deployment model is this?',
      'CYOD', ['COPE', 'BYOD', 'VDI'],
      'Choose your own device (CYOD) offers a choice from an approved list while the company owns and controls the phone. COPE gives everyone the company\'s standard phone.'),
    mcq('An attacker persuades a mobile network to move an employee\'s number to a new SIM card. Which sign-in method does this defeat?',
      'One-time codes sent by SMS', ['Codes from an authenticator app', 'A hardware security key', 'A fingerprint on a company laptop'],
      'SIM swapping sends the victim\'s texts to the attacker, codes included. App codes, security keys and biometrics stay on the victim\'s own devices.'),
  ],
};
