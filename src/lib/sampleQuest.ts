import type { QuestData } from './types';

export const SAMPLE_QUEST: QuestData = {
  questTitle: 'Cell Biology: Odyssey of the Living Cell',
  documentName: 'BIO_101_Cell_Biology_Core_Concepts.pptx',
  totalSourceUnits: 8,
  chapters: [
    {
      chapterNumber: 1,
      sageTitle: 'Chapter 1: Sage of Organelles & Mitosis',
      biome: 'forest',
      sourceRange: 'Organelles & Division',
      sageBlessingText:
        'Every membrane and organelle works in harmony. Carry this clarity past the Emerald Gate.',
      rewardGems: 10,
      demons: [
        {
          id: 'bio-ch1-d1',
          name: 'Ribosome Stalker',
          role: 'Guardian of Protein Synthesis',
          sourceRef: 'Organelles',
          question:
            'Which organelle translates messenger RNA (mRNA) sequences directly into polypeptide chains?',
          options: [
            'The ribosome, operating either free in the cytosol or bound to the rough ER.',
            'The smooth endoplasmic reticulum, which stores calcium and detoxifies lipids.',
            'The Golgi apparatus, which synthesizes ATP from glucose.',
            'The lysosome, which replicates nuclear chromosomes during interphase.',
          ],
          correctIndex: 0,
          hint: 'This non-membrane-bound complex is composed of rRNA and proteins that read mRNA codons.',
          passLine: 'The Ribosome Stalker bows and dissolves into emerald light.',
        },
        {
          id: 'bio-ch1-d2',
          name: 'Lipid Sentinel',
          role: 'Warden of Membrane Transport',
          sourceRef: 'Membranes',
          question:
            'How does active transport across a plasma membrane differ from facilitated diffusion?',
          options: [
            'Active transport moves solutes down their concentration gradient without energy.',
            'Active transport moves solutes against their concentration gradient using ATP.',
            'Active transport only occurs for nonpolar gases like oxygen and carbon dioxide.',
            'Active transport destroys phospholipid bilayers to release cytoplasmic water.',
          ],
          correctIndex: 1,
          hint: 'Moving molecules uphill from low to high concentration requires cellular energy input.',
          passLine: 'The Lipid Sentinel lowers its twin spears, clearing the forest path.',
        },
        {
          id: 'bio-ch1-d3',
          name: 'Golgi Gargoyle',
          role: 'Keeper of Vesicular Sorting',
          sourceRef: 'Endomembrane System',
          question:
            'What is the primary function of the Golgi apparatus within eukaryotic cells?',
          options: [
            'Modifying, sorting, and packaging proteins and lipids into vesicles for secretion.',
            'Generating NADH during the citric acid cycle inside the inner matrix.',
            'Synthesizing ribosomal subunits inside the dense nucleolus.',
            'Conducting photosynthesis across stacked thylakoid membranes.',
          ],
          correctIndex: 0,
          hint: 'Think of this organelle as the cell’s post office receiving cargo from the ER.',
          passLine: 'Stone wings fold inward as the emerald barrier opens.',
        },
        {
          id: 'bio-ch1-d4',
          name: 'Spindle Wraith',
          role: 'Phantom of Mitosis',
          sourceRef: 'Cell Cycle',
          question: 'During which phase of mitosis do sister chromatids separate toward opposite poles?',
          options: [
            'Metaphase, when chromosomes align along the equatorial plate.',
            'Anaphase, when cohesin proteins cleave and spindle fibers shorten.',
            'Prophase, when chromatin first condenses and the nuclear envelope fragments.',
            'Telophase, when two new nuclear envelopes reform around decondensing DNA.',
          ],
          correctIndex: 1,
          hint: 'Look for the phase whose name begins with "A" for pulling chromatids apart.',
          passLine: 'The Spindle Wraith shatters, unlocking the Ancient Sage’s emerald altar.',
        },
      ],
    },
    {
      chapterNumber: 2,
      sageTitle: 'Chapter 2: Sage of Cellular Energetics',
      biome: 'citadel',
      sourceRange: 'Respiration & ATP',
      sageBlessingText:
        'Only the power of the proton gradient stands between darkness and dawn. Strike down Malakor!',
      rewardGems: 10,
      demons: [
        {
          id: 'bio-ch2-d1',
          name: 'Cytosol Fiend',
          role: 'Lurker of Glycolysis',
          sourceRef: 'Glycolysis',
          question:
            'Where in a eukaryotic cell does glycolysis occur, and what are its direct net products per glucose?',
          options: [
            'In the mitochondrial matrix, yielding 36 ATP and six carbon dioxide molecules.',
            'In the cytosol, yielding 2 net ATP, 2 NADH, and 2 pyruvate molecules.',
            'In the thylakoid lumen, producing molecular oxygen and NADPH.',
            'Inside lysosomes, hydrolyzing glycogen into amino acids.',
          ],
          correctIndex: 1,
          hint: 'Glycolysis is an anaerobic pathway taking place outside organelles in the cell fluid.',
          passLine: 'The Cytosol Fiend recoils from your blade and fades into violet mist.',
        },
        {
          id: 'bio-ch2-d2',
          name: 'Cristae Ravager',
          role: 'Herald of the Electron Chain',
          sourceRef: 'Oxidative Phosphorylation',
          question:
            'Which molecule serves as the final electron acceptor at Complex IV of aerobic respiration?',
          options: [
            'Carbon dioxide, which dissolves into bicarbonate ions.',
            'Molecular oxygen (O2), which combines with protons to form water.',
            'Pyruvate, which reduces directly into acetyl-CoA.',
            'Nitrogen gas, which fixes into ammonium inside the matrix.',
          ],
          correctIndex: 1,
          hint: 'Without this gas inhaled during breathing, the electron transport chain stalls.',
          passLine: 'The Ravager dissolves, revealing the inner spire of the Shadow Citadel.',
        },
        {
          id: 'bio-ch2-d3',
          name: 'Thylakoid Shadow',
          role: 'Warden of Chloroplast Capture',
          sourceRef: 'Photosynthesis',
          question:
            'During the light-dependent reactions of photosynthesis, what is the role of splitting water (H2O)?',
          options: [
            'It provides replacement electrons for Photosystem II and releases O2 gas.',
            'It consumes ATP to convert glucose directly into starch.',
            'It fixes atmospheric carbon dioxide into RuBP inside the stroma.',
            'It pumps potassium ions out of guard cells to close stomata.',
          ],
          correctIndex: 0,
          hint: 'Photolysis replaces excited electrons lost by chlorophyll and produces breathable oxygen.',
          passLine: 'The Shadow yields, leaving only the throne of Demon Lord Malakor.',
        },
        {
          id: 'bio-ch2-d4',
          name: 'Demon Lord Malakor',
          role: 'Archfiend of the Crystal Prison',
          sourceRef: 'Chemiosmosis',
          question:
            'How does ATP synthase generate ATP during mitochondrial chemiosmosis?',
          options: [
            'By burning glucose directly to fuse phosphate groups onto AMP.',
            'Protons (H+) flow down their electrochemical gradient through ATP synthase, spinning its rotor to phosphorylate ADP.',
            'By pumping sodium ions into the nucleus to unwind double-stranded DNA.',
            'By absorbing heat from surrounding cytoplasm to drive endergonic hydrolysis.',
          ],
          correctIndex: 1,
          hint: 'Picture a molecular turbine powered by H+ ions rushing from the intermembrane space back into the matrix.',
          passLine: 'Malakor’s dark blade shatters—Queen Aurelia’s crystal prison bursts into golden dawn!',
        },
      ],
    },
  ],
};
