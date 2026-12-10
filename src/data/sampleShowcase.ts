import type { CachedGameStore, EnkaResponse } from '../types/enka';

export const SAMPLE_ENKA_RESPONSE: EnkaResponse = {
  uid: '600001919',
  ttl: 60,
  playerInfo: {
    nickname: 'AetherFlex',
    level: 60,
    worldLevel: 9,
    signature: '240+ CV Emblem farmer | Showcase synced',
    finishAchievementNum: 1184,
    towerFloorIndex: 12,
    towerLevelIndex: 3,
    towerStarIndex: 36,
    theaterActIndex: 10,
    theaterModeIndex: 3,
    theaterStarIndex: 10,
    profilePicture: {
      avatarId: 10000052,
    },
  },
  avatarInfoList: [
    {
      avatarId: 10000052, // Raiden Shogun
      propMap: {
        '1002': { type: 1002, ival: '6' },
        '4001': { type: 4001, ival: '90' },
      },
      talentIdList: [521, 522],
      skillDepotId: 5201,
      skillLevelMap: { '10521': 9, '10522': 10, '10525': 10 },
      proudSkillExtraLevelMap: {},
      fetterInfo: { expLevel: 10 },
      fightPropMap: {
        '2000': 19420,
        '2001': 2285,
        '2002': 864,
        '20': 0.764,
        '22': 1.728,
        '23': 2.742,
        '28': 42,
        '41': 1.163,
      },
      equipList: [
        {
          itemId: 13509,
          weapon: { level: 90, promoteLevel: 6, affixMap: { '113509': 0 } },
          flat: {
            nameTextMapHash: 'sample_w_engulfing',
            rankLevel: 5,
            itemType: 'ITEM_WEAPON',
            icon: 'UI_EquipIcon_Pole_Narukami',
            weaponStats: [
              { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 608 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 55.1 },
            ],
          },
        },
        {
          itemId: 94543,
          reliquary: {
            level: 21,
            mainPropId: 14001,
            appendPropIdList: [
              501204, 501223, 501064, 501233,
              501203, 501224, 501204, 501222, 501234,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_emblem_flower',
            setNameTextMapHash: 'sample_set_emblem',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15020_4',
            equipType: 'EQUIP_BRACER',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 11.3 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 21.0 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 5.8 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
            ],
          },
        },
        {
          itemId: 94523,
          reliquary: {
            level: 21,
            mainPropId: 12001,
            appendPropIdList: [
              501204, 501224, 501063, 501232,
              501224, 501203, 501223, 501204, 501064,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_emblem_plume',
            setNameTextMapHash: 'sample_set_emblem',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15020_2',
            equipType: 'EQUIP_NECKLACE',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ATTACK', statValue: 311 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 11.3 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.2 },
            ],
          },
        },
        {
          itemId: 94553,
          reliquary: {
            level: 21,
            mainPropId: 10007,
            appendPropIdList: [
              501203, 501224, 501064, 501242,
              501204, 501224, 501203, 501223,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_emblem_sands',
            setNameTextMapHash: 'sample_set_emblem',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15020_5',
            equipType: 'EQUIP_SHOES',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 51.8 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 10.9 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 5.8 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 19 },
            ],
          },
        },
        {
          itemId: 94513,
          reliquary: {
            level: 21,
            mainPropId: 15002,
            appendPropIdList: [
              501204, 501223, 501234, 501063,
              501224, 501204, 501224, 501233,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_emblem_goblet',
            setNameTextMapHash: 'sample_set_emblem',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15020_1',
            equipType: 'EQUIP_RING',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ELEC_ADD_HURT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.8 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 5.3 },
            ],
          },
        },
        {
          itemId: 94533,
          reliquary: {
            level: 21,
            mainPropId: 13007,
            appendPropIdList: [
              501224, 501233, 501064, 501243,
              501224, 501223, 501234, 501224, 501063,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_emblem_circlet',
            setNameTextMapHash: 'sample_set_emblem',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15020_3',
            equipType: 'EQUIP_DRESS',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_CRITICAL', statValue: 31.1 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 30.3 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 21 },
            ],
          },
        },
      ],
    },
    {
      avatarId: 10000089, // Furina
      propMap: {
        '1002': { type: 1002, ival: '6' },
        '4001': { type: 4001, ival: '90' },
      },
      talentIdList: [891, 892, 893],
      skillDepotId: 8901,
      skillLevelMap: { '10891': 6, '10892': 10, '10893': 10 },
      proudSkillExtraLevelMap: { '8932': 3 },
      fetterInfo: { expLevel: 10 },
      fightPropMap: {
        '2000': 41850,
        '2001': 1180,
        '2002': 742,
        '20': 0.824,
        '22': 2.286,
        '23': 1.685,
        '28': 23,
        '42': 0.466,
      },
      equipList: [
        {
          itemId: 11513,
          weapon: { level: 90, promoteLevel: 6, affixMap: { '111513': 0 } },
          flat: {
            nameTextMapHash: 'sample_w_splendor',
            rankLevel: 5,
            itemType: 'ITEM_WEAPON',
            icon: 'UI_EquipIcon_Sword_Regalis',
            weaponStats: [
              { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 542 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 88.2 },
            ],
          },
        },
        {
          itemId: 32543,
          reliquary: {
            level: 21,
            mainPropId: 14001,
            appendPropIdList: [
              501204, 501223, 501034, 501233,
              501203, 501224, 501033, 501204,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_gt_flower',
            setNameTextMapHash: 'sample_set_gt',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15032_4',
            equipType: 'EQUIP_BRACER',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 11.3 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 14.8 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.8 },
            ],
          },
        },
        {
          itemId: 32523,
          reliquary: {
            level: 21,
            mainPropId: 12001,
            appendPropIdList: [
              501203, 501224, 501034, 501234,
              501224, 501204, 501233, 501223, 501033,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_gt_plume',
            setNameTextMapHash: 'sample_set_gt',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15032_2',
            equipType: 'EQUIP_NECKLACE',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ATTACK', statValue: 311 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
            ],
          },
        },
        {
          itemId: 32553,
          reliquary: {
            level: 21,
            mainPropId: 10002,
            appendPropIdList: [
              501204, 501224, 501233, 501023,
              501204, 501234, 501223, 501203,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_gt_sands',
            setNameTextMapHash: 'sample_set_gt',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15032_5',
            equipType: 'EQUIP_SHOES',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 11.3 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 14.8 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_HP', statValue: 269 },
            ],
          },
        },
        {
          itemId: 32513,
          reliquary: {
            level: 21,
            mainPropId: 15004,
            appendPropIdList: [
              501204, 501223, 501034, 501234,
              501203, 501224, 501033, 501233,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_gt_goblet',
            setNameTextMapHash: 'sample_set_gt',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15032_1',
            equipType: 'EQUIP_RING',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_WATER_ADD_HURT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 14.8 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
            ],
          },
        },
        {
          itemId: 32533,
          reliquary: {
            level: 21,
            mainPropId: 13007,
            appendPropIdList: [
              501224, 501034, 501234, 501243,
              501224, 501223, 501033, 501233,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_gt_circlet',
            setNameTextMapHash: 'sample_set_gt',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15032_3',
            equipType: 'EQUIP_DRESS',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_CRITICAL', statValue: 31.1 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 21 },
            ],
          },
        },
      ],
    },
    {
      avatarId: 10000087, // Neuvillette
      propMap: {
        '1002': { type: 1002, ival: '6' },
        '4001': { type: 4001, ival: '90' },
      },
      talentIdList: [871],
      skillDepotId: 8701,
      skillLevelMap: { '10871': 10, '10872': 8, '10875': 9 },
      proudSkillExtraLevelMap: {},
      fetterInfo: { expLevel: 10 },
      fightPropMap: {
        '2000': 43120,
        '2001': 1124,
        '2002': 670,
        '20': 0.638,
        '22': 2.946,
        '23': 1.246,
        '28': 37,
        '42': 0.466,
      },
      equipList: [
        {
          itemId: 14514,
          weapon: { level: 90, promoteLevel: 6, affixMap: { '114514': 0 } },
          flat: {
            nameTextMapHash: 'sample_w_tome',
            rankLevel: 5,
            itemType: 'ITEM_WEAPON',
            icon: 'UI_EquipIcon_Catalyst_Iudex',
            weaponStats: [
              { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 542 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 88.2 },
            ],
          },
        },
        {
          itemId: 31543,
          reliquary: {
            level: 21,
            mainPropId: 14001,
            appendPropIdList: [
              501204, 501224, 501034, 501233,
              501224, 501223, 501203, 501034,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_mh_flower',
            setNameTextMapHash: 'sample_set_mh',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15031_4',
            equipType: 'EQUIP_BRACER',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.7 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.8 },
            ],
          },
        },
        {
          itemId: 31523,
          reliquary: {
            level: 21,
            mainPropId: 12001,
            appendPropIdList: [
              501204, 501224, 501033, 501234,
              501204, 501224, 501203, 501223, 501034,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_mh_plume',
            setNameTextMapHash: 'sample_set_mh',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15031_2',
            equipType: 'EQUIP_NECKLACE',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ATTACK', statValue: 311 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 11.3 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 6.5 },
            ],
          },
        },
        {
          itemId: 31553,
          reliquary: {
            level: 21,
            mainPropId: 10002,
            appendPropIdList: [
              501204, 501224, 501233, 501024,
              501224, 501203, 501223, 501234,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_mh_sands',
            setNameTextMapHash: 'sample_set_mh',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15031_5',
            equipType: 'EQUIP_SHOES',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_HP', statValue: 299 },
            ],
          },
        },
        {
          itemId: 31513,
          reliquary: {
            level: 21,
            mainPropId: 15004,
            appendPropIdList: [
              501204, 501224, 501034, 501242,
              501204, 501223, 501033, 501224,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_mh_goblet',
            setNameTextMapHash: 'sample_set_mh',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15031_1',
            equipType: 'EQUIP_RING',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_WATER_ADD_HURT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.8 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 19 },
            ],
          },
        },
        {
          itemId: 31533,
          reliquary: {
            level: 21,
            mainPropId: 13008,
            appendPropIdList: [
              501204, 501034, 501233, 501242,
              501204, 501204, 501034, 501203,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_mh_circlet',
            setNameTextMapHash: 'sample_set_mh',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_15031_3',
            equipType: 'EQUIP_DRESS',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 62.2 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 15.2 },
              { appendPropId: 'FIGHT_PROP_HP_PERCENT', statValue: 11.7 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.8 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 19 },
            ],
          },
        },
      ],
    },
    {
      avatarId: 10000002, // Kamisato Ayaka
      propMap: {
        '1002': { type: 1002, ival: '6' },
        '4001': { type: 4001, ival: '90' },
      },
      talentIdList: [],
      skillDepotId: 201,
      skillLevelMap: { '10024': 10, '10018': 9, '10019': 10 },
      proudSkillExtraLevelMap: {},
      fetterInfo: { expLevel: 10 },
      fightPropMap: {
        '2000': 19840,
        '2001': 2190,
        '2002': 784,
        '20': 0.432,
        '22': 2.684,
        '23': 1.384,
        '28': 21,
        '46': 0.616,
      },
      equipList: [
        {
          itemId: 11509,
          weapon: { level: 90, promoteLevel: 6, affixMap: { '111509': 0 } },
          flat: {
            nameTextMapHash: 'sample_w_mistsplitter',
            rankLevel: 5,
            itemType: 'ITEM_WEAPON',
            icon: 'UI_EquipIcon_Sword_Narukami',
            weaponStats: [
              { appendPropId: 'FIGHT_PROP_BASE_ATTACK', statValue: 674 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 44.1 },
            ],
          },
        },
        {
          itemId: 71543,
          reliquary: {
            level: 21,
            mainPropId: 14001,
            appendPropIdList: [
              501204, 501224, 501064, 501233,
              501224, 501223, 501063, 501203,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_bs_flower',
            setNameTextMapHash: 'sample_set_bs',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_14001_4',
            equipType: 'EQUIP_BRACER',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_HP', statValue: 4780 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.8 },
            ],
          },
        },
        {
          itemId: 71523,
          reliquary: {
            level: 21,
            mainPropId: 12001,
            appendPropIdList: [
              501203, 501224, 501064, 501234,
              501224, 501224, 501064, 501233,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_bs_plume',
            setNameTextMapHash: 'sample_set_bs',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_14001_2',
            equipType: 'EQUIP_NECKLACE',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ATTACK', statValue: 311 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 3.5 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 23.3 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.7 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
            ],
          },
        },
        {
          itemId: 71553,
          reliquary: {
            level: 21,
            mainPropId: 10004,
            appendPropIdList: [
              501204, 501224, 501234, 501053,
              501204, 501223, 501224, 501233,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_bs_sands',
            setNameTextMapHash: 'sample_set_bs',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_14001_5',
            equipType: 'EQUIP_SHOES',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.8 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 12.3 },
              { appendPropId: 'FIGHT_PROP_ATTACK', statValue: 18 },
            ],
          },
        },
        {
          itemId: 71513,
          reliquary: {
            level: 21,
            mainPropId: 15007,
            appendPropIdList: [
              501204, 501224, 501064, 501233,
              501224, 501203, 501223, 501063,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_bs_goblet',
            setNameTextMapHash: 'sample_set_bs',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_14001_1',
            equipType: 'EQUIP_RING',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_ICE_ADD_HURT', statValue: 46.6 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 7.4 },
              { appendPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 22.5 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.1 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 5.8 },
            ],
          },
        },
        {
          itemId: 71533,
          reliquary: {
            level: 21,
            mainPropId: 13008,
            appendPropIdList: [
              501204, 501064, 501234, 501243,
              501204, 501203, 501064, 501204,
            ],
          },
          flat: {
            nameTextMapHash: 'sample_art_bs_circlet',
            setNameTextMapHash: 'sample_set_bs',
            rankLevel: 5,
            itemType: 'ITEM_RELIQUARY',
            icon: 'UI_RelicIcon_14001_3',
            equipType: 'EQUIP_DRESS',
            reliquaryMainstat: { mainPropId: 'FIGHT_PROP_CRITICAL_HURT', statValue: 62.2 },
            reliquarySubstats: [
              { appendPropId: 'FIGHT_PROP_CRITICAL', statValue: 15.2 },
              { appendPropId: 'FIGHT_PROP_ATTACK_PERCENT', statValue: 11.7 },
              { appendPropId: 'FIGHT_PROP_CHARGE_EFFICIENCY', statValue: 6.5 },
              { appendPropId: 'FIGHT_PROP_ELEMENT_MASTERY', statValue: 21 },
            ],
          },
        },
      ],
    },
  ],
};

// Minimal offline fallback store so Sample UID renders cleanly even if GitHub store is unreachable
export const FALLBACK_SAMPLE_STORE: CachedGameStore = {
  fetchedAt: 0,
  characters: {
    '10000052': {
      Element: 'Electric',
      SkillOrder: [10521, 10522, 10525],
      Skills: {
        '10521': 'Skill_A_03',
        '10522': 'Skill_S_Shougun_01',
        '10525': 'Skill_E_Shougun_01',
      },
      ProudMap: { '10521': 521, '10522': 522, '10525': 529 },
      NameTextMapHash: 'sample_c_raiden',
      SideIconName: 'UI_AvatarIcon_Side_Shougun',
      QualityType: 'QUALITY_ORANGE',
    },
    '10000089': {
      Element: 'Water',
      SkillOrder: [10891, 10892, 10893],
      Skills: {
        '10891': 'Skill_A_01',
        '10892': 'Skill_S_Furina_01',
        '10893': 'Skill_E_Furina_01',
      },
      ProudMap: { '10891': 8931, '10892': 8932, '10893': 8939 },
      NameTextMapHash: 'sample_c_furina',
      SideIconName: 'UI_AvatarIcon_Side_Furina',
      QualityType: 'QUALITY_ORANGE',
    },
    '10000087': {
      Element: 'Water',
      SkillOrder: [10871, 10872, 10875],
      Skills: {
        '10871': 'Skill_A_Catalyst_MD',
        '10872': 'Skill_S_Neuvillette_01',
        '10875': 'Skill_E_Neuvillette_01',
      },
      ProudMap: { '10871': 871, '10872': 872, '10875': 879 },
      NameTextMapHash: 'sample_c_neuv',
      SideIconName: 'UI_AvatarIcon_Side_Neuvillette',
      QualityType: 'QUALITY_ORANGE',
    },
    '10000002': {
      Element: 'Ice',
      SkillOrder: [10024, 10018, 10019],
      Skills: {
        '10024': 'Skill_A_01',
        '10018': 'Skill_S_Ayaka_01',
        '10019': 'Skill_E_Ayaka',
      },
      ProudMap: { '10024': 231, '10018': 232, '10019': 239 },
      NameTextMapHash: 'sample_c_ayaka',
      SideIconName: 'UI_AvatarIcon_Side_Ayaka',
      QualityType: 'QUALITY_ORANGE',
    },
  },
  loc: {
    sample_c_raiden: 'Raiden Shogun',
    sample_c_furina: 'Furina',
    sample_c_neuv: 'Neuvillette',
    sample_c_ayaka: 'Kamisato Ayaka',
    sample_w_engulfing: 'Engulfing Lightning',
    sample_w_splendor: 'Splendor of Tranquil Waters',
    sample_w_tome: 'Tome of the Eternal Flow',
    sample_w_mistsplitter: 'Mistsplitter Reforged',
    sample_set_emblem: 'Emblem of Severed Fate',
    sample_set_gt: 'Golden Troupe',
    sample_set_mh: 'Marechaussee Hunter',
    sample_set_bs: 'Blizzard Strayer',
    sample_art_emblem_flower: 'Magnificent Tsuba',
    sample_art_emblem_plume: 'Sundered Feather',
    sample_art_emblem_sands: 'Storm Cage',
    sample_art_emblem_goblet: 'Scarlet Vessel',
    sample_art_emblem_circlet: 'Ornate Kabuto',
    sample_art_gt_flower: "Golden Song's Variation",
    sample_art_gt_plume: "Golden Bird's Shedding",
    sample_art_gt_sands: 'Golden Era’s Prelude',
    sample_art_gt_goblet: "Golden Night's Bustle",
    sample_art_gt_circlet: "Golden Troupe's Reward",
    sample_art_mh_flower: "Hunter's Brooch",
    sample_art_mh_plume: "Masterpiece's Overture",
    sample_art_mh_sands: 'Moment of Judgment',
    sample_art_mh_goblet: 'Forgotten Vessel',
    sample_art_mh_circlet: "Veteran's Visage",
    sample_art_bs_flower: 'Snowswept Memory',
    sample_art_bs_plume: "Icebreaker's Resolve",
    sample_art_bs_sands: "Frozen Homeland's Demise",
    sample_art_bs_goblet: 'Frost-Weaved Dignity',
    sample_art_bs_circlet: 'Broken Rime’s Echo',
  },
};

export function mergeWithSampleFallback(store: CachedGameStore | null): CachedGameStore {
  if (!store) return FALLBACK_SAMPLE_STORE;
  return {
    ...store,
    characters: { ...FALLBACK_SAMPLE_STORE.characters, ...store.characters },
    loc: { ...FALLBACK_SAMPLE_STORE.loc, ...store.loc },
  };
}
