<?php

namespace App\Enums;

enum LinkResult
{
    /** The page opened. */
    case Working;

    /** The site says the page does not exist. */
    case Missing;

    /** The site did not answer, which may be temporary. */
    case Unreachable;

    /** The address leads to a private network, so it was not opened. */
    case Refused;

    /** The site answered but blocks automated visits, so nothing can be concluded. */
    case Unknown;
}
