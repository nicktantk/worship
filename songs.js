// Song library.
//
// Two kinds of entries:
//
// 1. A full song: has a `chordpro` chart (chords in [brackets] right before
//    the syllable they land on). See README.md for the format.
//
// 2. A placeholder: just `title` and `artist`. It shows in the list as
//    "No chart yet". To fill it in, add a `chordpro: \`...\`` field with the
//    chart from your church's licensed copy (e.g. CCLI SongSelect).
//
// The `id` (used in the link) is made from the title automatically,
// unless you set one yourself.

window.SONGS = [

  // ---------- Public-domain hymns (complete) ----------

  {
    chordpro: `
{title: Beautiful Savior}
{artist: Traditional (Silesian), trans. J. A. Seiss}
{key: D}

{start_of_verse: Verse 1}
[D]Beautiful [A]Savior, [D]King of cre[G]ation,
[D]Son of [Em]God and [A]Son of [D]Man!
[D]Truly I'd [G]love Thee, [D]truly I'd [A]serve Thee,
[D]Light of my [G]soul, my [Em]joy, [A7]my [D]crown.
{end_of_verse}

{start_of_verse: Verse 2}
[D]Fair are the [A]meadows, [D]fair are the [G]woodlands,
[D]Robed in [Em]flowers of [A]blooming [D]spring;
[D]Jesus is [G]fairer, [D]Jesus is [A]purer;
[D]He makes our [G]sorrowing [Em]spi[A7]rit [D]sing.
{end_of_verse}

{start_of_verse: Verse 3}
[D]Fair is the [A]sunshine, [D]fair is the [G]moonlight,
[D]Bright the [Em]sparkling [A]stars on [D]high;
[D]Jesus shines [G]brighter, [D]Jesus shines [A]purer
[D]Than all the [G]angels [Em]in [A7]the [D]sky.
{end_of_verse}

{start_of_verse: Verse 4}
[D]Beautiful [A]Savior, [D]Lord of the [G]nations,
[D]Son of [Em]God and [A]Son of [D]Man!
[D]Glory and [G]honor, [D]praise, ado[A]ration,
[D]Now and for[G]ever[Em]more [A7]be [D]Thine!
{end_of_verse}
`
  },

  {
    chordpro: `
{title: Blessed Assurance}
{artist: Fanny Crosby & Phoebe Knapp (hymn, 1873)}
{key: D}

{start_of_verse: Verse 1}
[D]Blessed as[G]surance, [D]Jesus is mine!
[D]O what a fore[G]taste of [E7]glory di[A]vine!
[D]Heir of sal[G]vation, [D]purchase of [Bm]God,
[E7]Born of His [A]Spirit, [A7]washed in His [D]blood.
{end_of_verse}

{start_of_chorus: Chorus}
[D]This is my story, [G]this is my [D]song,
[D]Praising my Savior [E7]all the day [A]long;
[D]This is my story, [G]this is my [D]song,
[G]Praising my [D]Savior [A7]all the day [D]long.
{end_of_chorus}

{start_of_verse: Verse 2}
[D]Perfect sub[G]mission, [D]perfect delight,
[D]Visions of rap[G]ture now [E7]burst on my [A]sight;
[D]Angels de[G]scending [D]bring from a[Bm]bove
[E7]Echoes of [A]mercy, [A7]whispers of [D]love.
{end_of_verse}

{start_of_verse: Verse 3}
[D]Perfect sub[G]mission, [D]all is at rest;
[D]I in my Sav[G]ior am [E7]happy and [A]blest,
[D]Watching and [G]waiting, [D]looking a[Bm]bove,
[E7]Filled with His [A]goodness, [A7]lost in His [D]love.
{end_of_verse}
`
  },

  {
    chordpro: `
{title: Holy, Holy, Holy}
{artist: Reginald Heber & John B. Dykes (hymn, 1826)}
{key: D}

{start_of_verse: Verse 1}
[D]Holy, holy, [Bm]holy! [G]Lord God Al[D]mighty!
[D]Early in the [G]morning our [D]song shall rise to [A]Thee;
[D]Holy, holy, [Bm]holy, [G]merciful and [D]mighty!
[G]God in three [D]Persons, [G]bless[D]ed [A7]Trin[D]ity!
{end_of_verse}

{start_of_verse: Verse 2}
[D]Holy, holy, [Bm]holy! [G]All the saints a[D]dore Thee,
[D]Casting down their [G]golden crowns a[D]round the glassy [A]sea;
[D]Cherubim and [Bm]seraphim [G]falling down be[D]fore Thee,
[G]Which wert, and [D]art, and [G]ever[D]more [A7]shalt [D]be.
{end_of_verse}

{start_of_verse: Verse 3}
[D]Holy, holy, [Bm]holy! [G]Though the darkness [D]hide Thee,
[D]Though the eye of [G]sinful man Thy [D]glory may not [A]see;
[D]Only Thou art [Bm]holy; [G]there is none be[D]side Thee,
[G]Perfect in [D]power, in [G]love, [D]and [A7]puri[D]ty.
{end_of_verse}

{start_of_verse: Verse 4}
[D]Holy, holy, [Bm]holy! [G]Lord God Al[D]mighty!
[D]All Thy works shall [G]praise Thy name, in [D]earth, and sky, and [A]sea;
[D]Holy, holy, [Bm]holy, [G]merciful and [D]mighty!
[G]God in three [D]Persons, [G]bless[D]ed [A7]Trin[D]ity!
{end_of_verse}
`
  },

  // ---------- Placeholders: paste licensed charts in ----------

  { title: "10,000 Reasons (Bless the Lord)", artist: "Matt Redman" },
  { title: "Alabaster Heart", artist: "Bethel Music, Kalley" },
  { title: "All Hail King Jesus", artist: "Bethel Music" },
  { title: "All to Us", artist: "Hallal Music" },
  { title: "Amazing Grace (My Chains Are Gone)", artist: "Chris Tomlin" },
  { title: "At the Cross (Love Ran Red)", artist: "Chris Tomlin" },
  { title: "Battle Belongs", artist: "Phil Wickham" },
  { title: "Beautiful Saviour (Planetshakers)", artist: "Planetshakers", id: "beautiful-saviour-planetshakers" },
  { title: "Been So Good", artist: "Elevation Worship" },
  { title: "Blessed Be Your Name", artist: "Matt Redman" },
  { title: "Broken Vessels (Amazing Grace)", artist: "Hillsong Worship" },
  { title: "Build My Life", artist: "Housefires" },
  { title: "Christ Is Enough", artist: "Hillsong Worship" },
  { title: "Come Holy Spirit", artist: "Word of Life Christian Center" },
  { title: "Cornerstone", artist: "Hillsong Worship" },
  { title: "Everlasting God", artist: "Lincoln Brewster" },
  { title: "Forever", artist: "Bethel Music" },
  { title: "Forever Yours", artist: "JPCC Worship" },
  { title: "Fresh Wind", artist: "Hillsong Worship" },
  { title: "From the Inside Out", artist: "Hillsong UNITED" },
  { title: "Give Us Clean Hands", artist: "Chris Tomlin" },
  { title: "God of Love", artist: "Jana Alayra" },
  { title: "Good Good Father", artist: "Chris Tomlin" },
  { title: "Goodness of God", artist: "Bethel Music, Jenn Johnson" },
  { title: "Gratitude", artist: "Brandon Lake" },
  { title: "Here I Am to Worship", artist: "Hillsong Worship" },
  { title: "Here I Am, Lord", artist: "John Michael Talbot" },
  { title: "Here I Bow", artist: "Jenn Johnson" },
  { title: "Holy Forever", artist: "Bethel Music" },
  { title: "Hosanna", artist: "Hillsong UNITED" },
  { title: "How Great Is Our God", artist: "Chris Tomlin" },
  { title: "I Believe", artist: "Phil Wickham" },
  { title: "I Give You My Heart", artist: "Hillsong Worship" },
  { title: "I Offer My Life", artist: "Don Moen" },
  { title: "I See Grace", artist: "Bob Fitts" },
  { title: "I Speak Jesus", artist: "Charity Gayle" },
  { title: "In Christ Alone", artist: "Passion" },
  { title: "Indescribable", artist: "Chris Tomlin" },
  { title: "Jesus It Is You", artist: "Sidney Mohede" },
  { title: "Joy", artist: "Planetshakers" },
  { title: "King of Kings", artist: "Hillsong Worship" },
  { title: "King of My Heart", artist: "John Mark McMillan" },
  { title: "Leave Me Astounded", artist: "Planetshakers" },
  { title: "Lion and the Lamb", artist: "Bethel Music, Leeland" },
  { title: "Living Hope", artist: "Phil Wickham" },
  { title: "Lord, I Need You", artist: "Matt Maher" },
  { title: "Lord You Are Always Here", artist: "Livets Ord Worship" },
  { title: "Love of God", artist: "Brandon Lake, Phil Wickham" },
  { title: "Love on the Line", artist: "Hillsong Worship" },
  { title: "Made Me Glad", artist: "Hillsong Worship" },
  { title: "Majestic", artist: "Lincoln Brewster" },
  { title: "Man of Sorrows", artist: "Hillsong Worship" },
  { title: "Mighty to Save", artist: "Hillsong Worship" },
  { title: "More Than Enough", artist: "JPCC Worship" },
  { title: "Never Once", artist: "Matt Redman" },
  { title: "No Longer Slaves", artist: "Bethel Music" },
  { title: "No One But You", artist: "Hillsong Worship" },
  { title: "No Other Name", artist: "Hillsong Worship" },
  { title: "O Come to the Altar", artist: "Elevation Worship" },
  { title: "O Come, All You Unfaithful", artist: "Sovereign Grace Music" },
  { title: "O Lord My Rock and My Redeemer", artist: "Sovereign Grace Music" },
  { title: "O Praise the Name (Anástasis)", artist: "Hillsong Worship" },
  { title: "Oceans (Where Feet May Fail)", artist: "Hillsong UNITED" },
  { title: "One Way", artist: "Hillsong Worship" },
  { title: "Open the Eyes of My Heart", artist: "Paul Baloche" },
  { title: "Our God", artist: "Chris Tomlin" },
  { title: "Peace Has Come", artist: "Hillsong Worship" },
  { title: "Power of Your Love", artist: "Hillsong Worship" },
  { title: "Raise a Hallelujah", artist: "Bethel Music" },
  { title: "Reckless Love", artist: "Cory Asbury" },
  { title: "Reign Forever", artist: "BBTC" },
  { title: "Revelation Song", artist: "Passion, Kari Jobe" },
  { title: "Reward", artist: "Josh Yeoh" },
  { title: "Shout to the Lord", artist: "Hillsong Worship" },
  { title: "Simple Gospel", artist: "United Pursuit" },
  { title: "Sinking Deep", artist: "Hillsong Young & Free" },
  { title: "So Will I (100 Billion X)", artist: "Hillsong Worship" },
  { title: "So You Would Come", artist: "Hillsong Worship" },
  { title: "Sovereign Over Us", artist: "Michael W. Smith" },
  { title: "Still", artist: "Hillsong Worship" },
  { title: "Stronger", artist: "Hillsong Worship" },
  { title: "Stronger Than a Thousand Seas", artist: "Planetshakers" },
  { title: "Thank You Jesus for the Blood", artist: "Charity Gayle" },
  { title: "That's What We Came Here For", artist: "Hillsong Worship" },
  { title: "The Heart of Worship", artist: "Matt Redman" },
  { title: "The Passion", artist: "Hillsong Worship" },
  { title: "The Potter's Hand", artist: "Hillsong Worship" },
  { title: "This I Believe (The Creed)", artist: "Hillsong Worship" },
  { title: "This Is Amazing Grace", artist: "Phil Wickham" },
  { title: "This Is Our Time", artist: "Planetshakers" },
  { title: "Throne Room", artist: "Awaken Generation" },
  { title: "Turn Your Eyes", artist: "Sovereign Grace Music" },
  { title: "Unbroken Praise", artist: "Matt Redman" },
  { title: "Way Maker", artist: "Leeland" },
  { title: "What a Beautiful Name", artist: "Hillsong Worship" },
  { title: "Who You Say I Am", artist: "Hillsong Worship" },
  { title: "With Everything", artist: "Hillsong UNITED" },
  { title: "Won't Stop Now", artist: "Elevation Worship" },
  { title: "Worthy / You Are Holy / We Fall Down", artist: "Bethel Music, John Wilds" },
  { title: "Worthy Is the Lamb", artist: "Hillsong Worship" },
  { title: "Yet Not I but Through Christ in Me", artist: "CityAlight" }
];
